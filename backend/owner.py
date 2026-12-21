"""Account gate for HTTPS and optional loopback sessions."""
import os
import secrets
from time import monotonic

import bcrypt
from accounts import authenticate as member, principal
from fastapi.responses import HTMLResponse, RedirectResponse, JSONResponse
from starlette.concurrency import run_in_threadpool

COOKIE = "__Host-studio"
LOGIN = """<!doctype html><html lang="en"><meta name="viewport" content="width=device-width">
<title>Sign in to your workshop</title>
<style>body{margin:0;background:#131613;display:grid;place-items:center;min-height:100svh;
font:17px system-ui;color:#181611}main{background:#ece6c8;padding:32px;border-radius:24px;
width:min(380px,75vw)}input,button{display:block;box-sizing:border-box;width:100%;
font:inherit;padding:14px;border:2px solid;border-radius:14px;margin-top:12px}
button{background:#d9b45b;font-weight:bold;cursor:pointer}h1{letter-spacing:-.06em}</style>
<main>✦　PRIVATE WORKSHOP<h1>TITLE</h1><p>MESSAGE</p>
<form action="ACTION" method="post">
<label>Username<input name="username" autocomplete="username" required value="DEFAULT"></label>
<label>Password<input type="password" name="password" required autocomplete="PURPOSE"></label>
EXTRA<button>TITLE →</button></form><p>SWITCH</p></main></html>"""


def install(app, limiter, local=False):
    owner = b"" if local else os.environ["OWNER_HASH"].encode()
    origins = ({"http://" + host + ":" + port for host in ("localhost", "127.0.0.1")
                for port in ("3088", "3091")} if local else {os.environ["STUDIO_ORIGIN"]})
    if not local and (not owner.startswith((b"$2a$", b"$2b$", b"$2y$")) or len(owner) != 60):
        raise RuntimeError("Supply an owner bcrypt hash.")
    cookie = "local-studio" if local else COOKIE
    sessions = {}

    @app.middleware("http")
    async def authenticate(request, call_next):
        path = request.url.path
        now = monotonic()
        for token, (expires, _) in list(sessions.items()):
            if expires <= now:
                sessions.pop(token, None)
        token = request.cookies.get(cookie, "")
        action = path.removeprefix("/api/account/") if local else path[1:]
        signup = action == "signup"

        def page(message="", code=200):
            headers = {"Cache-Control":"no-store", "Content-Security-Policy":
                       "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'"}
            if local:
                return JSONResponse({"detail":message}, code, headers=headers)
            switch = '<a href="/login">Sign in</a>' if signup else '<a href="/signup">Sign up with an invitation</a>'
            extra = """<label>Invitation code<input type="password" name="invite" required autocomplete="off"></label>
                <p>Use 3–32 letters, numbers, underscores or hyphens for your username.
                Passwords need 15+ characters and at most 72 bytes.</p>""" if signup else ""
            html = (LOGIN.replace("TITLE", "Sign up" if signup else "Sign in")
                    .replace("ACTION", "/signup" if signup else "/login")
                    .replace("DEFAULT", "" if signup else "owner")
                    .replace("PURPOSE", "new-password" if signup else "current-password")
                    .replace("EXTRA", extra).replace("SWITCH", switch).replace("MESSAGE", message))
            return HTMLResponse(html, code, headers=headers)

        if action in ("login", "logout", "signup"):
            if not local and request.method == "GET" and action != "logout":
                return page()
            if request.method != "POST" or request.headers.get("origin") not in origins:
                return page("Invalid request.", 403)
            if action == "logout":
                sessions.pop(token, None)
                response = page() if local else RedirectResponse("/login", 303)
                response.delete_cookie(cookie, secure=not local, httponly=True, samesite="strict")
                response.headers["Clear-Site-Data"] = '"cache", "storage"'
                return response
            if limiter.retry_after("accounts", now):
                return page("Too many attempts. Wait a minute before retrying.", 429)
            size = request.headers.get("content-length", "")
            if (not size.isdigit() or len(size)>4 or int(size)>1024 or "transfer-encoding" in request.headers
                    or request.headers.get("content-type","").split(";")[0] != "application/x-www-form-urlencoded"):
                return page("Invalid request.", 400)
            form = await request.form()
            name = str(form.get("username", "owner")).strip().lower()
            password = str(form.get("password", "")).encode()
            if name == "owner" and not local and not signup:
                valid = 1 <= len(password) <= 72 and await run_in_threadpool(bcrypt.checkpw, password, owner)
            else:
                valid = await run_in_threadpool(member, name, password, signup, str(form.get("invite","")), not local)
            if not valid:
                return page("Could not create account. Check the details or try another username." if signup
                            else "Unable to sign in.", 403 if local else 401)
            sessions.pop(token, None)
            if len(sessions)>=128:
                sessions.pop(next(iter(sessions)))
            token = secrets.token_urlsafe(32)
            sessions[token] = (now + 3600, name)
            response = page() if local else RedirectResponse("/", 303)
            response.set_cookie(cookie, token, max_age=3600, secure=not local, httponly=True, samesite="strict")
            response.headers["Cache-Control"]="no-store"
            return response
        if not local and token not in sessions and path != "/health":
            if path.startswith("/api/"):
                return JSONResponse({"detail":"Session expired. Sign in again."},401)
            return RedirectResponse("/login",303)
        expires, request.state.username = sessions.get(token, (0,""))
        request.state.remaining = max(0, int(expires-now))
        context = principal.set(token if token in sessions else "")
        try:
            return await call_next(request)
        finally:
            principal.reset(context)
