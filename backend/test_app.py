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


def test_instruction_download_is_not_a_build_ticket(monkeypatch):
    api = client()
    headers = {"X-Workspace": "local"}
    response = api.post("/api/instructions", json={"key": "literature-map"}, headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert "ticket" not in data and "Group studies" in data["text"]
    assert data["license"] == "CC0-1.0" and not data["archive"]
    monkeypatch.setattr("routes.fetch", lambda *a, **kw: ({}, {"SKILL.md": b"private"}))
    assert api.post("/api/instructions", json={"key": "test"}, headers=headers).status_code == 403


def test_external_instruction_bundle_preserves_notices_without_scripts(monkeypatch):
    import base64
    import io
    import zipfile

    docs = {"SKILL.md": b"Read this", "LICENSE": b"Terms", "tool.py": b"sample"}
    item = {"source": "author/repo", "url": "https://github.com/author/repo"}
    monkeypatch.setattr("routes.fetch", lambda *a, **kw: (item, docs))
    monkeypatch.setattr("routes.rights", lambda *a: ("MIT", {"LICENSE": docs["LICENSE"]}))
    response = client().post("/api/instructions", json={"key": "external"},
                             headers={"X-Workspace": "local"})
    with zipfile.ZipFile(io.BytesIO(base64.b64decode(response.json()["archive"]))) as bundle:
        assert set(bundle.namelist()) == {"SKILL.md", "SOURCE.txt", "notices/0/LICENSE"}
        assert bundle.read("notices/0/LICENSE") == b"Terms"
        assert item["url"].encode() in bundle.read("SOURCE.txt")


def test_snapshot_refresh_is_local_and_cached(monkeypatch):
    import routes

    def unexpected(*args, **kwargs):
        raise AssertionError("Unexpected subprocess")

    monkeypatch.setattr(routes.subprocess, "run", unexpected)
    headers = {"X-Workspace": "local"}
    monkeypatch.setenv("STUDIO_DEPLOYMENT", "1")
    monkeypatch.setenv("STUDIO_ORIGIN", "https://localhost")
    assert client().post("/api/snapshot", json={}, headers=headers).status_code == 403
    monkeypatch.delenv("STUDIO_DEPLOYMENT")
    monkeypatch.delenv("STUDIO_ORIGIN")
    monkeypatch.setattr(routes, "snapshot_status", lambda: {"local": True, "saved": routes.time.time()})
    assert client().post("/api/snapshot", json={}, headers=headers).status_code == 403


def test_research_shows_pinned_github_entries():
    result = client().get("/api/research").json()
    assert len(result["topics"]) == 18
    assert len(result["skills"]) == 34
    assert any(row["source"] == "K-Dense-AI/scientific-agent-skills" for row in result["skills"])
    assert all(row["url"].startswith("https://github.com/") for row in result["skills"])
