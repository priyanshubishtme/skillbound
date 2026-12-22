import bcrypt
import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient

import catalog
import curation
from app import create_app


def test_publication(monkeypatch, tmp_path):
    monkeypatch.setenv("ACCOUNT_DIR", str(tmp_path))
    monkeypatch.setenv("LOCALAPPDATA", str(tmp_path))
    folder = tmp_path / "SkillboundPrivate"
    folder.mkdir()
    (folder / "admin.hash").write_bytes(bcrypt.hashpw(b"test-only", bcrypt.gensalt(4)))
    for key in ("ITEMS", "BASE", "FEATURED", "LEADERS", "DIRECTORY"):
        monkeypatch.setattr(catalog, key, getattr(catalog, key).copy())
    monkeypatch.setattr(catalog, "INDEX", catalog.INDEX)
    monkeypatch.setattr(catalog, "FEATURED_GZIP", catalog.FEATURED_GZIP)
    monkeypatch.setattr(catalog, "APPEARANCE", catalog.APPEARANCE)
    monkeypatch.setattr(catalog, "MATCH_INDEX", catalog.MATCH_INDEX)
    origin = "http://localhost:3091"
    c = TestClient(create_app(), base_url=origin, headers={"origin":origin, "x-workspace":"local"})
    url = "https://github.com/sample/unique-placeholder-abc"
    change = dict(version=0, settings=dict(headline="Studio", batches=[
        dict(category="Research", links=url+"\n"+url, limit=1)]))
    assert c.get("/api/admin").status_code == 403
    assert c.post("/api/admin/publish", json=change).status_code == 403
    assert c.post("/api/account/login", data={"password":"wrong"}).status_code == 403
    assert c.post("/api/account/login", data={"password":"test-only"}).status_code == 200
    preview = c.post("/api/admin/preview", json=change).json()
    assert len(preview["picks"]) == 2
    assert curation.current()["version"] == 0
    assert c.post("/api/admin/publish", json=change).status_code == 200
    assert c.post("/api/admin/publish", json=change).status_code == 409
    catalog.load_snapshot()
    assert any(r.get("url") == url for r in c.get("/api/match-index").json())
    assert catalog.search("")[0]["url"] == url
    assert catalog.browse("unique-placeholder-abc")["total"] == 1
    with monkeypatch.context() as guard:
        guard.setattr(curation, "current", lambda: pytest.fail("Unexpected settings read"))
        appearance = c.get("/api/appearance").json()
    shelf = c.get("/api/library")
    assert shelf.headers["content-encoding"] == "gzip"
    assert shelf.json()[0]["url"] == url
    assert shelf.json() == c.get("/api/library", headers={"Accept-Encoding":"identity"}).json()
    assert appearance["headline"] == "Studio" and "batches" not in appearance
    state = c.get("/api/admin").json()
    restore = dict(version=1, settings=state["previous"])
    assert c.post("/api/admin/publish", json=restore).status_code == 200
    assert c.get("/api/appearance").json()["version"] == 2
    assert all(r.get("url") != url for r in c.get("/api/library").json())
    assert catalog.browse("unique-placeholder-abc")["total"] == 0
    assert all(r.get("url") != url for r in c.get("/api/match-index").json())
    assert c.post("/api/account/logout").status_code == 200
    assert c.get("/api/admin").status_code == 403


@pytest.mark.parametrize("link", [
    "https://github.com/name/../tree/main/sample",
    "https://skills.sh.evil.invalid/user/repo/skill",
    "https://github.com/owner/repo?token=private",
    "https://github.com/name/repo/blob/main/file.js",
])
def test_link_validation(link):
    with pytest.raises(HTTPException):
        curation.parse_url(link)


def test_update_report():
    base = dict(category="Coding", source="sample/catalog")
    before = {"old": dict(base, name="old"), "same": dict(base, name="same")}
    after = {str(i): dict(base, name=str(i)) for i in range(10)}
    after["same"] = before["same"]
    result = curation.directory_changes(before, after)
    assert result["added"] == 10 and result["removed"] == 1
    assert result["categories"] == {"Coding": 10}
    assert len(result["examples"]) == 8
    assert curation.directory_changes(after, after)["examples"] == []


def test_shared_library_reads():
    from concurrent.futures import ThreadPoolExecutor

    def read(i):
        return catalog.browse("")["rows"] if i % 2 else catalog.search("review")

    with ThreadPoolExecutor(max_workers=6) as pool:
        assert all(pool.map(read, range(48)))


def test_owner_member_controls(monkeypatch, tmp_path):
    monkeypatch.setenv("ACCOUNT_DIR", str(tmp_path))
    monkeypatch.setenv("LOCALAPPDATA", str(tmp_path))
    folder = tmp_path / "SkillboundPrivate"
    folder.mkdir()
    (folder / "admin.hash").write_bytes(bcrypt.hashpw(b"test-only", bcrypt.gensalt(4)))
    app = create_app()
    origin = "http://localhost:3091"
    headers = {"origin": origin, "x-workspace": "local"}
    owner = TestClient(app, base_url=origin, headers=headers)
    reader = TestClient(app, base_url=origin, headers=headers)
    path = "/api/admin/members"
    login = "/api/account/login"
    account = dict(username="reader", password="test password for member")
    change = dict(name="reader", enabled=False)
    assert reader.post("/api/account/signup", data=account).status_code == 200
    assert reader.get(path).status_code == 403
    assert reader.post(path, json=change).status_code == 403
    assert owner.post(login, data={"password":"test-only"}).status_code == 200
    assert owner.get(path).json() == [dict(name="reader", enabled=True)]
    assert owner.post(path, json=dict(name="owner", enabled=False)).status_code == 400
    assert owner.post(path, json=change).status_code == 200
    assert reader.get("/api/session").json()["username"] == ""
    assert reader.post(login, data=account).status_code == 403
    assert owner.get(path).json() == [change]
    assert owner.post(path, json=dict(name="reader", enabled=True)).status_code == 200
    assert reader.post(login, data=account).status_code == 200
