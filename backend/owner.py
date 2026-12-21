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
LOGIN = """<!doctype html><html lang="en"><meta name="viewport" content="width=device-width">
<title>TITLE · Skillbound</title>
<style>
*{box-sizing:border-box}
body{margin:0;min-height:100svh;display:grid;place-items:center;background:#102422;padding:clamp(14px,4vw,76px);
font:16px/1.5 system-ui,sans-serif;color:#102522}
main{display:grid;grid-template-columns:1.04fr 1fr;width:min(1120px,100%);background:#fffcf0;padding:12px;border-radius:34px}
aside{display:flex;flex-direction:column;justify-content:space-between;min-height:630px;gap:100px;
border-radius:24px;padding:clamp(28px,3.6vw,52px);color:white;
background:linear-gradient(180deg,#0e1a1fc9,transparent 31%,transparent 43%,#0b2423f7 95%),url(/admin-trail.webp) 46% 42%/cover}
.brand{display:flex;align-items:center;gap:10px;font-weight:800;font-size:28px;letter-spacing:-1.4px}
aside b{display:block;font-size:clamp(34px,3.6vw,52px);letter-spacing:-.055em;line-height:1.05;max-width:13ch}
aside p{margin:16px 0 0;color:#fff6df;max-width:39ch;line-height:1.6}
section{align-self:center;padding:clamp(32px,5vw,76px)}
small{display:inline-flex;align-items:center;gap:8px;color:#46605a;font-size:12px;font-weight:750;letter-spacing:.12em}
small:before{content:"";width:9px;height:9px;border-radius:50%;background:#daa73b}
h1{font-size:clamp(38px,4.2vw,58px);line-height:1.08;letter-spacing:-.058em;margin:16px 0}
section p{color:#485852;margin:12px 0;font-size:15px}
form{margin:28px 0 22px}
label{display:block;font-size:15px;font-weight:650;margin-top:18px}
input,button{display:block;width:100%;font:inherit;font-size:16px;font-weight:450;background:white;
padding:14px 16px;border:1px solid #a8afa4;border-radius:14px;margin-top:7px}
button{background:#143e34;color:white;border:0;cursor:pointer;font-weight:700;margin-top:26px;border-radius:100px}
button:hover{background:#205947}a{color:#194c40;text-underline-offset:4px;font-weight:700}
:focus-visible{outline:3px solid #ab6218;outline-offset:3px}
[role=alert]:not(:empty){background:#f4d3be;padding:12px;border-radius:12px}
@media(max-width:780px){
main{display:block;max-width:520px;padding:8px;border-radius:26px}
aside{min-height:180px;padding:20px;border-radius:20px;gap:28px;background-position:center 36%}
aside b{font-size:25px;max-width:none}aside p{font-size:14px;margin-top:6px;line-height:1.4}
.brand{font-size:22px}section{padding:26px 18px}form{margin:20px 0}
}
</style>
<main><aside><div class="brand"><svg width="38" viewBox="0 0 48 48" aria-hidden="true">
<path fill="currentColor" d="M2 13Q15 14 22 23V43Q14 36 2 35ZM46 13Q33 14 26 23V43Q34 36 46 35Z"/>
<path fill="#ffce67" d="M24 0Q25 10 34 11Q25 12 24 22Q23 12 14 11Q24 10 24 0"/></svg>Skillbound</div>
<div><b>Find the right skill for your AI agent.</b><p>Explore the library, check skills for risks and build a workflow you can reuse.</p></div></aside>
<section><small>MEMBER WORKSPACE</small><h1>TITLE</h1><p>INTRO</p><p role="alert">MESSAGE</p>
<form action="ACTION" method="post">
<label>Username<input name="username" autocomplete="username" required placeholder="USERNAME_HINT"></label>
<label>Password<input type="password" name="password" required autocomplete="PURPOSE"></label>
EXTRA<button>TITLE →</button></form><p>SWITCH</p></section></main>
<script nonce="NONCE">
const invite=document.querySelector('[name=invite]');
if(invite && location.hash.startsWith('#invite=')){
 const code=location.hash.slice(8);
 history.replaceState(null,'',location.pathname);
 if(/^[a-zA-Z0-9_-]{43}$/.test(code))invite.value=code;
}
</script></html>"""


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

        if not local and path == "/admin-trail.webp" and request.method == "GET":
            return await call_next(request)
        accepting = False
        if not local and action in ("login", "signup"):
            accepting = (await run_in_threadpool(invitations.status))["open"]

        def page(message="", code=200):
            nonce = secrets.token_urlsafe(24)
            headers = {"Cache-Control":"no-store", "X-Content-Type-Options":"nosniff",
                       "Referrer-Policy":"same-origin", "X-Frame-Options":"DENY", "Content-Security-Policy":
                       f"default-src 'none'; img-src 'self'; script-src 'nonce-{nonce}'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'"}
            if local:
                return JSONResponse({"detail":message}, code, headers=headers)
            switch = '<a href="/login">Sign in</a>' if signup else '<a href="/signup">Sign up with an invitation</a>'
            if not accepting:
                if signup and request.method == "GET":
                    closed = LOGIN.split("<form ")[0].replace("TITLE", "Sign up").replace(
                        "INTRO", "Registration is closed. Only invited members can join Skillbound. Ask the workspace owner for a new invitation link.").replace("MESSAGE", "")
                    return HTMLResponse(closed + '<a href="/login">Back to sign in</a></section></main></html>', headers=headers)
                switch = "New registrations are closed. Ask the workspace owner for an invitation."
            extra = """<label>Invitation code<input type="password" name="invite" required autocomplete="off"></label>
                <p>Use 3–32 letters, numbers, underscores or hyphens. The name owner is reserved.
                Passwords need 15+ characters and at most 72 bytes.</p>""" if signup else ""
            html = (LOGIN.replace("TITLE", "Sign up" if signup else "Sign in")
                    .replace("INTRO", "You’re joining Skillbound by invitation. Choose your own username and password." if signup
                             else "Sign in to open your Skillbound tools and restore your saved skills.")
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
