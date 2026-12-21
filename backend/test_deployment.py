from fastapi.testclient import TestClient

from app import create_app, WindowLimit


def test_production_limits_separate_page_assets_and_api(monkeypatch):
    monkeypatch.setenv("STUDIO_DEPLOYMENT", "1")
    monkeypatch.setenv("STUDIO_ORIGIN", "https://skills.example.org")
    client = TestClient(create_app(WindowLimit(count=2)), base_url="http://localhost")
    for _ in range(4):
        assert client.get("/_next/static/not-real.js").status_code == 404
    assert client.get("/api/library").status_code == 200
    assert client.get("/api/library").status_code == 200
    assert client.get("/api/library").status_code == 429


def test_deployment_rejects_wrong_origin(monkeypatch):
    monkeypatch.setenv("STUDIO_DEPLOYMENT", "1")
    monkeypatch.setenv("STUDIO_ORIGIN", "https://skills.example.org")
    client = TestClient(create_app(), base_url="http://localhost")
    headers = {"x-workspace": "local"}
    assert client.post("/api/scan", headers=headers, json={}).status_code == 403
    headers["Origin"] = "https://skills.example.org"
    assert client.post("/api/scan", headers=headers, json={}).status_code == 400
