"""Account gate for HTTPS and optional loopback sessions."""
from pathlib import Path
import hashlib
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
button{background:#d9b45b;font-weight:bold;cursor:pointer}h1{letter-spacing:-.06em}
body{background:radial-gradient(ellipse at top left,#486052,#132723 62%);padding:18px;box-sizing:border-box}
main{background:#fffbec;width:min(420px,90vw);box-sizing:border-box;border:1px solid #201a0f;box-shadow:0 8px #c49a50}
main>small{letter-spacing:.17em;color:#455f4c;font-weight:750;font-size:12px}
h1{font-size:42px;line-height:1;margin:22px 0 12px}
label{display:block;font-size:15px;font-weight:650;margin-top:20px}
input{border:1px solid #90856a;background:white;margin-top:6px}
button{color:#fff9e4;background:#173b32;border-color:#173b32;margin-top:24px;border-radius:50px}
button:hover{background:#285643}
a{color:#254737;text-underline-offset:3px;font-weight:bold}
p{font-size:15px;line-height:1.5}
:focus-visible{outline:3px solid #ab6218;outline-offset:3px}
[role=alert]:not(:empty){background:#f4d3be;padding:10px;border-radius:10px}
</style>
<main><small>✦　SKILLBOUND　 /　 PRIVATE WORKSHOP</small><h1>TITLE</h1><p>INTRO</p><p role="alert">MESSAGE</p>
<form action="ACTION" method="post">
<label>Username<input name="username" autocomplete="username" required placeholder="USERNAME_HINT"></label>
<label>Password<input type="password" name="password" required autocomplete="PURPOSE"></label>
EXTRA<button>TITLE →</button></form><p>SWITCH</p></main></html>"""


def install(app, limiter, local=False):
    path = Path(os.environ.get("LOCALAPPDATA", Path.home())) / "SkillboundPrivate" / "admin.hash"
    owner = (path.read_bytes() if path.is_file() else b"") if local else os.environ["OWNER_HASH"].encode()
    origins = ({"http://" + host + ":" + port for host in ("localhost", "127.0.0.1")
                for port in ("3088", "3091")} if local else {os.environ["STUDIO_ORIGIN"]})
    if not local and (not owner.startswith((b"$2a$", b"$2b$", b"$2y$")) or len(owner) != 60):
        raise RuntimeError("Supply an owner bcrypt hash.")
    cookie = "local-studio" if local else COOKIE
    sessions = {}

    def identifier(secret):
        return hashlib.sha256(secret.encode()).digest()

    @app.middleware("http")
    async def authenticate(request, call_next):
        path = request.url.path
        now = monotonic()
        for token, (expires, _) in list(sessions.items()):
            if expires <= now:
                sessions.pop(token, None)
        token = identifier(request.cookies.get(cookie, ""))
        action = path.removeprefix("/api/account/") if local else path[1:]
        signup = action == "signup"

        def page(message="", code=200):
            headers = {"Cache-Control":"no-store", "X-Content-Type-Options":"nosniff",
                       "Referrer-Policy":"same-origin", "X-Frame-Options":"DENY", "Content-Security-Policy":
                       "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'"}
            if local:
                return JSONResponse({"detail":message}, code, headers=headers)
            switch = '<a href="/login">Sign in</a>' if signup else '<a href="/signup">Sign up with an invitation</a>'
            accepting = len(os.getenv("STUDIO_INVITE", "").encode()) >= 24
            if not accepting:
                if signup and request.method == "GET":
                    closed = LOGIN.split("<form ")[0].replace("TITLE", "Sign up").replace(
                        "INTRO", "Registration is closed. Ask the owner to enable invitations.").replace("MESSAGE", "")
                    return HTMLResponse(closed + '<a href="/login">Back to sign in</a></main></html>', headers=headers)
                switch = "New registrations are closed. Existing members can still sign in."
            extra = """<label>Invitation code<input type="password" name="invite" required autocomplete="off"></label>
                <p>Use 3–32 letters, numbers, underscores or hyphens. The name owner is reserved.
                Passwords need 15+ characters and at most 72 bytes.</p>""" if signup else ""
            html = (LOGIN.replace("TITLE", "Sign up" if signup else "Sign in")
                    .replace("INTRO", "Use the invitation code from the owner. Choose your own username and password." if signup
                             else "Members and the site owner sign in here. Use your own username and password.")
                    .replace("USERNAME_HINT", "Choose a username" if signup else "Username or owner")
                    .replace("ACTION", "/signup" if signup else "/login")
                    .replace("PURPOSE", "new-password" if signup else "current-password")
                    .replace("EXTRA", extra).replace("SWITCH", switch).replace("MESSAGE", message))
            return HTMLResponse(html, code, headers=headers)

        if action in ("login", "logout", "signup"):
            if not local and request.method == "GET" and action != "logout":
                return page()
            if request.method != "POST" or request.headers.get("origin") not in origins:
                return page("Could not verify this site. Reload the sign-in page and try again.", 403)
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
            if name == "owner" and owner and not signup:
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
            sessions[identifier(token)] = (now + 3600, name)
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
