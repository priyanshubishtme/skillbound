from fastapi.testclient import TestClient

from app import WindowLimit, create_app


def client():
    return TestClient(create_app(WindowLimit(count=2)), base_url="http://localhost")


def test_limits_ignore_forwarded_ips():
    api = client()
    assert api.get("/health").json() == {"status": "ok"}
    assert api.get("/missing").status_code == 404
    blocked = api.get("/health", headers={"X-Forwarded-For": "192.0.2.1"})
    assert blocked.status_code == 429
    assert 0 < int(blocked.headers["Retry-After"]) <= 60
    assert blocked.headers["Cache-Control"] == "no-store"


def test_limit_expires_and_bounds_memory():
    limit = WindowLimit(count=1, capacity=1)
    assert limit.retry_after("first", 0) == 0
    assert limit.retry_after("first", 59.5) == 1
    assert limit.retry_after("second", 59.5) > 0
    assert limit.retry_after("second", 60) == 0
    assert len(limit.clients) == 1


def test_reject_writes_and_unknown_hosts():
    api = client()
    assert api.post("/health").status_code == 405
    assert api.get("/health", headers={"Host": "untrusted.example"}).status_code == 400
