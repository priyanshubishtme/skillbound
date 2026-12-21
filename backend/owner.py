"""Account gate for HTTPS and optional loopback sessions."""
from pathlib import Path
import hashlib
import os
import secrets
from time import monotonic

import bcrypt
import invitations
from accounts import authenticate as member, principal
from fastapi.responses import HTMLResponse, RedirectResponse, JSONResponse
from starlette.concurrency import run_in_threadpool

COOKIE = "__Host-studio"
LOGIN = Path(__file__).with_name("auth.html").read_text(encoding="utf8")
PUBLIC_SITE = {"/", "/icon.svg", "/agent-480.webp", "/skills-480.webp", "/skills-960.webp",
               "/atlas.webp", "/night.webp", "/agent-960.webp", "/auth-display.woff2", "/auth-body.woff2"}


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

        if not local and request.method == "GET":
            if path in PUBLIC_SITE or path.startswith("/_next/static/"):
                return await call_next(request)
            if path == "/api/appearance" and token not in sessions:
                # Never include saved prompt templates or admin settings in the demo.
                return JSONResponse({"preview": True}, headers={"Cache-Control": "no-store"})
        accepting = False
        if not local and action in ("login", "signup"):
            accepting = (await run_in_threadpool(invitations.status))["open"]

        def page(message="", code=200):
            nonce = secrets.token_urlsafe(24)
            headers = {"Cache-Control":"no-store", "X-Content-Type-Options":"nosniff",
                       "Referrer-Policy":"same-origin", "X-Frame-Options":"DENY", "Content-Security-Policy":
                       f"default-src 'none'; img-src 'self'; font-src 'self'; script-src 'nonce-{nonce}'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'"}
            if local:
                return JSONResponse({"detail":message}, code, headers=headers)
            template = LOGIN
            heading = "Create your account" if signup else "Welcome back."
            intro = ("Open your invitation link or enter the code from the workspace owner." if signup
                     else "Sign in to access your skills, scans and saved shortlist.")
            switch = ('Already a member? <a href="/login">Sign in</a>' if signup
                      else 'Have an invitation? <a href="/signup">Sign up</a>')
            if not accepting:
                switch = 'New registrations are closed. <a href="/signup">How to join</a>'
                if signup:
                    heading = "Join Skillbound"
                    intro = "Registration is closed. You need an invitation to create an account."
                    before, _, rest = LOGIN.partition("<!--start-->")
                    template = before + """
                    <div class="closed"><b>How to get an invitation</b>
                    <p>Ask the person who shared Skillbound with you for a new invite link.
                    The workspace owner can create one in Admin → Member invitations.</p></div>
                    <a class="primary" href="/login">Back to sign in <span>→</span></a>
                    """ + rest.partition("<!--end-->")[2]
            extra = """<label>Invitation code<input type="password" name="invite" required autocomplete="off"></label>
                <p>Use 3–32 letters, numbers, underscores or hyphens. The name owner is reserved.
                Passwords need 15+ characters and at most 72 bytes.</p>""" if signup else ""
            html = (template.replace("TITLE", "Sign up" if signup else "Sign in")
                    .replace("LOGIN_CURRENT", '' if signup else 'aria-current="page"')
                    .replace("SIGNUP_CURRENT", 'aria-current="page"' if signup else '')
                    .replace("HEADING", heading).replace("INTRO", intro)
                    .replace("USERNAME_HINT", "Choose a username" if signup else "Username or owner")
                    .replace("ACTION", "/signup" if signup else "/login")
                    .replace("PURPOSE", "new-password" if signup else "current-password")
                    .replace("NONCE", nonce).replace("EXTRA", extra).replace("SWITCH", switch).replace("MESSAGE", message))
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
