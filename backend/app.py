import os
from routes import api
from owner import install
from accounts import shortlist
from catalog import ITEMS
from fastapi import HTTPException
from pydantic import BaseModel, Field


class Selection(BaseModel):
    ids: list[str] = Field(max_length=5)
from fastapi.exceptions import RequestValidationError

from collections import deque
from math import ceil
from time import monotonic

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from starlette.middleware.trustedhost import TrustedHostMiddleware


class WindowLimit:
    """Bound both request volume and the number of tracked clients."""

    def __init__(self, count=60, seconds=60, capacity=4096):
        self.count = count
        self.seconds = seconds
        self.capacity = capacity
        self.clients: dict[str, deque[float]] = {}

    def retry_after(self, address: str, now: float) -> int:
        cutoff = now - self.seconds
        if address not in self.clients and len(self.clients) >= self.capacity:
            self.clients = {
                key: visits for key, visits in self.clients.items()
                if visits[-1] > cutoff
            }
            if len(self.clients) >= self.capacity:
                return self.seconds

        visits = self.clients.setdefault(address, deque())
        while visits and visits[0] <= cutoff:
            visits.popleft()
        if len(visits) >= self.count:
            return ceil(visits[0] + self.seconds - now)
        visits.append(now)
        return 0


def create_app(limit: WindowLimit | None = None) -> FastAPI:
    app = FastAPI(openapi_url=None, docs_url=None, redoc_url=None)
    from urllib.parse import urlsplit
    hosts = ["localhost", "127.0.0.1"]
    if os.getenv("STUDIO_DEPLOYMENT") and os.getenv("STUDIO_ORIGIN"):
        hosts.append(urlsplit(os.environ["STUDIO_ORIGIN"]).hostname)
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=hosts)
    app.include_router(api)
    models = WindowLimit(count=5)
    expensive = WindowLimit(count=14)

    @app.exception_handler(RequestValidationError)
    async def validation(request, error):
        return JSONResponse({"detail": "Missing or invalid field. Check length and format."}, status_code=422)

    origin = os.getenv("STUDIO_ORIGIN")
    if os.getenv("STUDIO_DEPLOYMENT"):
        if not origin or not origin.startswith("https://"):
            raise RuntimeError("Set STUDIO_ORIGIN to the public HTTPS origin.")
        origins = (origin,)
    else:
        origins = ("", "http://127.0.0.1:3088", "http://localhost:3088",
                   "http://127.0.0.1:3091", "http://localhost:3091")
    requests = limit or WindowLimit()
    assets = WindowLimit(count=1800)

    @app.middleware("http")
    async def protect(request: Request, call_next):
        address = request.client.host if request.client else "unknown"
        static = (os.getenv("STUDIO_DEPLOYMENT") and request.method == "GET"
                  and not request.url.path.startswith(("/api/", "/health")))
        retry = (assets if static else requests).retry_after(address, monotonic())
        writes = request.method == "POST" and request.url.path.startswith("/api/")
        if writes or request.url.path == "/api/live":
            retry = retry or expensive.retry_after(address, monotonic())
        if writes and (request.url.path == "/api/model" or request.headers.get("x-model-key")):
            retry = retry or models.retry_after(address, monotonic())
        length = request.headers.get("content-length", "")
        if retry:
            response = JSONResponse(
                {"detail": "Too many requests. Try again later."},
                status_code=429,
                headers={"Retry-After": str(retry)},
            )
        elif writes and (not length.isdigit() or len(length) > 7 or int(length) > 550000
                         or "transfer-encoding" in request.headers):
            response = JSONResponse({"detail": "Body too large or missing length."}, status_code=413)
        elif writes and (request.headers.get("x-workspace") != "local"
                         or request.headers.get("origin", "") not in origins):
            response = JSONResponse({"detail": "Invalid request origin."}, status_code=403)
        elif request.method != "GET" and not writes:
            response = JSONResponse(
                {"detail": "Read only."}, status_code=405, headers={"Allow": "GET"}
            )
        else:
            response = await call_next(request)
        response.headers["Cache-Control"] = "no-store"
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Content-Security-Policy"] = "default-src 'none'"
        return response

    @app.get("/api/session")
    async def session(request: Request):
        return {"hosted": bool(os.getenv("STUDIO_DEPLOYMENT")),
                "username": getattr(request.state, "username", ""),
                "remaining": getattr(request.state, "remaining", 0),
                "github": bool(os.getenv("GITHUB_TOKEN")), "vercel": bool(os.getenv("VERCEL_OIDC_TOKEN") or os.getenv("VERCEL_TOKEN"))}

    def user(request):
        name = getattr(request.state, "username", "")
        if not name:
            raise HTTPException(403, "Sign in to save or restore a shortlist.")
        return name

    @app.get("/api/shortlist")
    def saved(request: Request):
        return shortlist(user(request))

    @app.get("/api/shortlist/books")
    def saved_books(request: Request):
        return [ITEMS[key] for key in shortlist(user(request)) if key in ITEMS]

    @app.post("/api/shortlist")
    def save(request: Request, selection: Selection):
        if any(key not in ITEMS for key in selection.ids):
            raise HTTPException(400, "Only indexed skills can be saved.")
        return shortlist(user(request), selection.ids)

    @app.get("/health")
    async def health():
        return {"status": "ok"}

    if not os.getenv("STUDIO_DEPLOYMENT"):
        install(app, WindowLimit(count=6), local=True)
    return app


app = create_app()
