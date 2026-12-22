"""Single-tenant production entry point. Put behind the authenticated TLS gateway."""
import base64
import hashlib
import os
import re
from pathlib import Path

from fastapi import HTTPException, Request
from fastapi.responses import FileResponse
from starlette.staticfiles import StaticFiles

from dotenv import load_dotenv
for filename in (".env.local", ".env"):
    load_dotenv(Path(__file__).resolve().parents[1] / filename)
if os.getenv("RENDER_EXTERNAL_URL"):
    os.environ.setdefault("STUDIO_ORIGIN", os.environ["RENDER_EXTERNAL_URL"].rstrip("/"))
    if not os.getenv("DATABASE_URL"):
        raise RuntimeError("Set DATABASE_URL before starting on Render.")

from app import app, WindowLimit
from owner import PUBLIC_SITE, install

ROOT = Path(os.environ["STUDIO_PUBLIC"]).resolve()
if not os.environ.get("STUDIO_DEPLOYMENT"):
    raise RuntimeError("Enable deployment mode to serve the release.")

pages = {p.stem: p for p in ROOT.glob("*.html")}
if not {"index", "find", "library", "scan", "build", "brief"} <= pages.keys():
    raise RuntimeError("Missing static site. Build the frontend first.")


def policy(page):
    text = page.read_text(encoding="utf-8")
    scripts = re.findall(r"<script\b[^>]*>(.*?)</script>", text, re.S)
    hashes = sorted({"'sha256-" + base64.b64encode(hashlib.sha256(script.encode()).digest()).decode()
                     + "'" for script in scripts if script})
    return "; ".join(["default-src 'self'", "script-src 'self' " + " ".join(hashes),
                      "style-src 'self' 'unsafe-inline'", "object-src 'none'",
                      "img-src 'self' data:", "frame-ancestors 'none'", "base-uri 'none'",
                      "connect-src 'self'", "form-action 'self'"])


policies = {name: policy(page) for name, page in pages.items()}


@app.middleware("http")
async def page_security(request: Request, call_next):
    response = await call_next(request)
    name = request.url.path.strip("/") or "index"
    response.headers["Content-Security-Policy"] = policies.get(name, "default-src 'none'")
    response.headers["Referrer-Policy"] = "same-origin"  # Keep Origin on same-site form POSTs.
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    response.headers["X-Frame-Options"] = "DENY"
    if name.startswith("_next/static/"):
        response.headers["Cache-Control"] = "public, max-age=31536000, immutable"
    elif response.status_code == 200 and request.url.path in PUBLIC_SITE - {"/", "/guide"}:
        response.headers["Cache-Control"] = "public, max-age=86400"
    return response


@app.get("/")
def home():
    return FileResponse(pages["index"])


@app.get("/{name}")
def route(name: str):
    if name in ("auth-display.woff2", "auth-body.woff2"):
        font = "bricolage-grotesque" if name == "auth-display.woff2" else "figtree"
        asset = next((ROOT / "_next/static/media").glob(font + "-latin-wght-normal.*.woff2"), None)
        if asset:
            return FileResponse(asset, media_type="font/woff2")
    if name == "world-report.csv":
        return FileResponse(ROOT / name, media_type="text/csv", filename=name)
    if name in pages:
        return FileResponse(pages[name])
    if re.fullmatch(r"[\w-]+\.(?:webp|svg|ico|png)", name) and (ROOT / name).is_file():
        return FileResponse(ROOT / name)
    raise HTTPException(404, "Page not found.")


app.mount("/_next", StaticFiles(directory=ROOT / "_next"))

install(app, WindowLimit(count=6))
