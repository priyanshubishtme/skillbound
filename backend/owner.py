"""Single-owner sessions for the private HTTPS release."""
import os
import secrets
from time import monotonic

import bcrypt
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
<main>✦　PRIVATE WORKSHOP<h1>Welcome back.</h1><p>MESSAGE</p>
<form action="/login" method="post"><label>Owner password
<input type="password" name="password" required autocomplete="current-password"></label>
<button>Sign in →</button></form></main></html>"""


def install(app, limiter):
    owner = os.environ["OWNER_HASH"].encode()
    origin = os.environ["STUDIO_ORIGIN"]
    if not owner.startswith((b"$2a$", b"$2b$", b"$2y$")) or len(owner) != 60:
        raise RuntimeError("Supply an owner bcrypt hash.")
    sessions = {}

    def page(message="", code=200):
        return HTMLResponse(LOGIN.replace("MESSAGE", message), status_code=code,
            headers={"Cache-Control":"no-store", "Content-Security-Policy":
                     "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'"})

    @app.middleware("http")
    async def authenticate(request, call_next):
        path = request.url.path
        now = monotonic()
        for token, expires in list(sessions.items()):
            if expires <= now:
                sessions.pop(token, None)
        token = request.cookies.get(COOKIE, "")
        if path in ("/login", "/logout"):
            if request.method == "GET" and path == "/login":
                return page()
            if request.method != "POST" or request.headers.get("origin") != origin:
                return page("Invalid request.", 403)
            if path == "/logout":
                sessions.pop(token, None)
                response = RedirectResponse("/login", 303)
                response.delete_cookie(COOKIE, secure=True, httponly=True, samesite="strict")
                response.headers["Clear-Site-Data"] = '"cache", "storage"'
                return response
            if limiter.retry_after("owner", now):
                return page("Too many attempts. Wait a minute before retrying.", 429)
            size = request.headers.get("content-length", "")
            if not size.isdigit() or len(size)>4 or int(size)>1024 or request.headers.get(
                    "content-type") != "application/x-www-form-urlencoded":
                return page("Invalid request.", 400)
            password = str((await request.form()).get("password", "")).encode()
            if not 1 <= len(password) <= 72 or not await run_in_threadpool(
                    bcrypt.checkpw, password, owner):
                return page("Unable to sign in.", 401)
            sessions.pop(token, None)
            if len(sessions)>=8:
                sessions.pop(next(iter(sessions)))
            token = secrets.token_urlsafe(32)
            sessions[token] = now + 3600
            response = RedirectResponse("/", 303)
            response.set_cookie(COOKIE, token, max_age=3600, secure=True, httponly=True, samesite="strict")
            response.headers["Cache-Control"]="no-store"
            return response
        if token not in sessions and path != "/health":
            if path.startswith("/api/"):
                return JSONResponse({"detail":"Session expired. Sign in again."},401)
            return RedirectResponse("/login",303)
        return await call_next(request)
