import bcrypt
from fastapi import FastAPI, Request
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
    @site.get("/")
    def home():
        return "demo"

    site.get("/guide")(home)
    assert c.get("/guide").json() == "demo"
    assert c.get("/").json() == "demo"
    assert c.get("/api/appearance").json() == {"preview": True}
    for path in ("/library", "/dashboard", "/admin", "/scan"):
        assert c.get(path).headers["location"] == "/login"
    assert c.post("/api/appearance").status_code == 401
    headers = {"origin": origin}
    assert c.get("/api/example").status_code == 401
    for path in ("/login", "/signup"):
        assert c.get(path).headers["referrer-policy"] == "same-origin"
        for untrusted in ("null", "https://other.example"):
            assert c.post(path, headers={"origin": untrusted}, data={"password":"test-only"}).status_code == 403
    assert c.post("/login", data={"password":"test-only"}).status_code == 403
    assert c.post("/login", headers=headers, data={"password":"no"}).status_code == 401
    result = c.post("/login", headers=headers, data={"password":"test-only"})
    assert result.status_code == 303 and result.headers["location"] == "/dashboard"
    assert "HttpOnly" in result.headers["set-cookie"]
    assert "Secure" in result.headers["set-cookie"]
    cookie = result.headers["set-cookie"].split(";")[0]
    assert c.get("/api/example").status_code == 200
    assert c.post("/logout", headers=headers).status_code == 303
    assert c.get("/api/example", headers={"cookie":cookie}).status_code == 401
    for _ in range(2):
        result = c.post("/login", headers=headers, data={"password":"no"})
    assert result.status_code == 429


def test_invited_member(monkeypatch, tmp_path):
    origin = "https://studio.example"
    monkeypatch.setenv("STUDIO_ORIGIN", origin)
    monkeypatch.setenv("OWNER_HASH", bcrypt.hashpw(b"test-only", bcrypt.gensalt(4)).decode())
    monkeypatch.setenv("ACCOUNT_DIR", str(tmp_path))
    site = FastAPI()
    install(site, WindowLimit(count=10))

    @site.get("/who")
    def identity(request: Request):
        return request.state.username

    c = TestClient(site, base_url=origin, follow_redirects=False, headers={"origin": origin})
    data = {"username":"reader", "password":"a long test password", "invite":"sample"*6}
    assert c.post("/signup", data=data).status_code == 401
    with monkeypatch.context() as guard:
        def unexpected_read():
            raise AssertionError("Account pages must load without a database connection")
        guard.setattr("invitations.current", unexpected_read)
        signup = c.get("/signup").text
        assert "by invitation only" in signup and "Invitation code" in signup
        assert 'href="/signup" aria-current="page"' in signup
        assert 'href="/signup"' in c.get("/login").text
    monkeypatch.setenv("STUDIO_INVITE", data["invite"])
    assert "Invitation code" in c.get("/signup").text
    assert c.post("/signup", data={**data,"username":"owner"}).status_code == 401
    assert c.post("/signup", data=data).headers["location"] == "/dashboard"
    assert c.get("/admin").headers["location"] == "/dashboard"
    assert c.get("/who").json() == "reader"
    assert c.post("/logout").status_code == 303
    assert c.get("/who").status_code == 303
    assert c.post("/signup", data=data).status_code == 401
    assert c.post("/login", data={**data,"password":"incorrect password"}).status_code == 401
    assert c.post("/login", data=data).status_code == 303
    assert c.get("/who").json() == "reader"
    assert data["password"].encode() not in (tmp_path / "members.sqlite3").read_bytes()


def test_local_sessions_and_tickets(monkeypatch, tmp_path):
    from app import create_app
    from builder import remember, recall
    monkeypatch.setenv("ACCOUNT_DIR", str(tmp_path))
    app = create_app()

    @app.get("/new-ticket")
    def issue():
        return remember({"example": True})

    @app.get("/check-ticket")
    def check(ticket: str):
        return recall(ticket)

    c = TestClient(app, base_url="http://localhost", headers={"Origin":"http://localhost:3091"})
    data = {"username":"artist","password":"a private test phrase"}
    assert c.post("/api/account/signup", data=data).status_code == 200
    ticket = c.get("/new-ticket").json()
    assert c.get("/check-ticket", params={"ticket":ticket}).json()["example"]
    assert c.post("/api/account/logout").status_code == 200
    assert c.get("/check-ticket", params={"ticket":ticket}).status_code == 410
    assert c.post("/api/account/login", data=data).status_code == 200
    assert c.get("/api/session").json()["username"] == "artist"
    assert c.get("/check-ticket", params={"ticket":ticket}).status_code == 410


def test_shortlist_survives_login_and_is_private(monkeypatch, tmp_path):
    from app import create_app
    monkeypatch.setenv("ACCOUNT_DIR", str(tmp_path))
    client = TestClient(create_app(), base_url="http://localhost",
                        headers={"Origin":"http://localhost:3091","x-workspace":"local"})
    data = {"username":"reader","password":"a private test phrase"}
    assert client.get("/api/shortlist").status_code == 403
    assert client.post("/api/account/signup", data=data).status_code == 200
    assert client.post("/api/shortlist", json={"ids":["meeting-notes"]}).status_code == 200
    assert client.post("/api/shortlist", json={"ids":["fake"]}).status_code == 400
    assert client.post("/api/account/logout").status_code == 200
    assert client.post("/api/account/signup", data={**data,"username":"other"}).status_code == 200
    assert client.get("/api/shortlist").json() == []
    assert client.post("/api/account/login", data=data).status_code == 200
    assert client.get("/api/shortlist").json() == ["meeting-notes"]


def test_existing_member_upgrades_after_login(tmp_path, monkeypatch):
    import sqlite3
    from accounts import authenticate
    monkeypatch.setenv("ACCOUNT_DIR", str(tmp_path))
    password = b"private testing phrase"
    old = bcrypt.hashpw(password, bcrypt.gensalt(4))
    db = sqlite3.connect(tmp_path / "members.sqlite3")
    try:
        db.execute("CREATE TABLE members (name TEXT PRIMARY KEY, password BLOB NOT NULL)")
        db.execute("INSERT INTO members VALUES ('reader', ?)", (old,))
        db.commit()
        assert not authenticate("reader", b"wrong test password", False, "", False)
        assert db.execute("SELECT password FROM members").fetchone()[0] == old
        assert authenticate("reader", password, False, "", False)
        assert db.execute("SELECT password FROM members").fetchone()[0].startswith(b"$argon2id$")
        assert authenticate("reader", password, False, "", False)
    finally:
        db.close()


def test_invitation_lifecycle(monkeypatch):
    import invitations
    import postgres
    from contextlib import nullcontext
    from unittest.mock import Mock

    db = Mock()
    monkeypatch.setattr(postgres, "enabled", lambda: True)
    monkeypatch.setattr(postgres, "connect", lambda: nullcontext(db))
    monkeypatch.setenv("STUDIO_INVITE", "legacy"*6)
    db.execute.return_value.fetchone.return_value = None
    assert invitations.accepts("legacy"*6)

    def change(create):
        result = invitations.change(create)
        args = db.execute.call_args.args[1]
        db.execute.return_value.fetchone.return_value = args
        return result["code"]

    first = change(True)
    assert invitations.accepts(first) and not invitations.accepts("legacy"*6)
    second = change(True)
    assert not invitations.accepts(first) and invitations.accepts(second)
    assert "code" not in invitations.status()
    with monkeypatch.context() as clock:
        clock.setattr(invitations.time, "time", lambda: 9999999999)
        assert not invitations.accepts(second)
    change(False)
    assert not invitations.accepts(second) and not invitations.accepts("legacy"*6)
