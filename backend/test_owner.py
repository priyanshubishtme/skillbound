import bcrypt
from fastapi import FastAPI
from fastapi.testclient import TestClient
from app import WindowLimit
from owner import install


def test_owner_session(monkeypatch):
    origin = "https://studio.example"
    monkeypatch.setenv("STUDIO_ORIGIN", origin)
    monkeypatch.setenv("OWNER_HASH", bcrypt.hashpw(b"test-only", bcrypt.gensalt(4)).decode())
    site = FastAPI()
    install(site, WindowLimit(count=3))

    @site.get("/api/example")
    def example():
        return {"ok": True}

    c = TestClient(site, base_url=origin, follow_redirects=False)
    headers = {"origin": origin}
    assert c.get("/api/example").status_code == 401
    assert c.post("/login", data={"password":"test-only"}).status_code == 403
    assert c.post("/login", headers=headers, data={"password":"no"}).status_code == 401
    result = c.post("/login", headers=headers, data={"password":"test-only"})
    assert result.status_code == 303
    assert "HttpOnly" in result.headers["set-cookie"]
    assert "Secure" in result.headers["set-cookie"]
    cookie = result.headers["set-cookie"].split(";")[0]
    assert c.get("/api/example").status_code == 200
    assert c.post("/logout", headers=headers).status_code == 303
    assert c.get("/api/example", headers={"cookie":cookie}).status_code == 401
    for _ in range(2):
        result = c.post("/login", headers=headers, data={"password":"no"})
    assert result.status_code == 429
