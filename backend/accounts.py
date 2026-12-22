"""Private workshop members. Credentials persist, sessions expire in memory."""
import os
import re
import secrets
import sqlite3
import postgres
import invitations
from contextlib import closing, contextmanager
from contextvars import ContextVar
from pathlib import Path

import bcrypt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError

principal = ContextVar("session", default="")
HASHER = PasswordHasher()
DUMMY = HASHER.hash(secrets.token_bytes(32)).encode()


@contextmanager
def member_db(create=True):
    if postgres.enabled():
        with postgres.connect() as db:
            db.execute("SET LOCAL search_path = skillbound, pg_catalog")
            if not db.execute("SELECT to_regclass('skillbound.disabled_members')").fetchone()[0]:
                if not create:
                    yield db, None
                    return
                db.execute("SELECT pg_advisory_xact_lock(72674381)")
                db.execute("CREATE TABLE IF NOT EXISTS skillbound.disabled_members ("
                           "name text PRIMARY KEY REFERENCES skillbound.members(name) ON DELETE CASCADE)")
            yield db, "%s"
        return
    folder = Path(os.getenv("ACCOUNT_DIR", Path.home() / ".shelfwise"))
    folder.mkdir(mode=0o700, parents=True, exist_ok=True)
    with closing(sqlite3.connect(folder / "members.sqlite3")) as db, db:
        db.execute("CREATE TABLE IF NOT EXISTS members (name TEXT PRIMARY KEY, password BLOB NOT NULL)")
        db.execute("CREATE TABLE IF NOT EXISTS disabled_members (name TEXT PRIMARY KEY)")
        yield db, "?"


def members():
    with member_db(create=False) as (db, param):
        if param is None:
            rows = db.execute("SELECT name FROM members WHERE name <> 'owner' ORDER BY name")
            return [dict(name=name, enabled=True) for name, in rows]
        rows = db.execute("SELECT m.name, d.name IS NULL FROM members m "
                          "LEFT JOIN disabled_members d ON d.name=m.name WHERE m.name <> 'owner' ORDER BY m.name")
        return [dict(name=name, enabled=bool(enabled)) for name, enabled in rows]


def set_access(name, enabled):
    if name == "owner":
        return False
    with member_db() as (db, param):
        if not db.execute(f"SELECT 1 FROM members WHERE name={param}", (name,)).fetchone():
            return False
        if enabled:
            db.execute(f"DELETE FROM disabled_members WHERE name={param}", (name,))
        else:
            db.execute(f"INSERT INTO disabled_members(name) VALUES ({param}) ON CONFLICT DO NOTHING", (name,))
        return True


def authenticate(name, password, signup, invitation, hosted):
    if not re.fullmatch("[a-z0-9_-]{3,32}", name) or name == "owner":
        return False
    if signup and hosted and not invitations.accepts(invitation):
        return False
    if not 15 <= len(password.decode()) or len(password) > 72 or b"\0" in password:
        return False
    if postgres.enabled():
        if signup:
            return postgres.member(name, HASHER.hash(password).encode())
        with member_db(create=False) as (db, param):
            condition = " AND name NOT IN (SELECT name FROM disabled_members)" if param else ""
            row = db.execute("SELECT password FROM members WHERE name=%s" + condition, (name,)).fetchone()
        return verify(name, password, row, postgres.member)
    with member_db() as (db, _):
        if signup:
            return bool(db.execute("INSERT OR IGNORE INTO members VALUES (?, ?)",
                                   (name, HASHER.hash(password).encode())).rowcount)
        row = db.execute("SELECT password FROM members WHERE name=? AND name NOT IN (SELECT name FROM disabled_members)", (name,)).fetchone()

        def update(user, hashed, old):
            db.execute("UPDATE members SET password=? WHERE name=? AND password=?", (hashed, user, old))

        return verify(name, password, row, update)


def verify(name, password, row, update):
    stored = row[0] if row else DUMMY
    legacy = stored.startswith((b"$2a$", b"$2b$", b"$2y$"))
    try:
        valid = bcrypt.checkpw(password, stored) if legacy else HASHER.verify(stored, password)
    except (InvalidHashError, VerificationError, ValueError):
        return False
    if not valid or not row:
        return False
    if legacy or HASHER.check_needs_rehash(stored.decode()):
        update(name, HASHER.hash(password).encode(), stored)
    return True


def shortlist(name, ids=None):
    if postgres.enabled():
        return postgres.shortlist(name, ids)
    directory = Path(os.getenv("ACCOUNT_DIR", Path.home() / ".shelfwise"))
    directory.mkdir(mode=0o700, parents=True, exist_ok=True)
    with closing(sqlite3.connect(directory / "members.sqlite3")) as db, db:
        db.execute("CREATE TABLE IF NOT EXISTS saved (username TEXT, skill TEXT, PRIMARY KEY(username,skill))")
        if ids is not None:
            db.execute("DELETE FROM saved WHERE username=?", (name,))
            db.executemany("INSERT INTO saved VALUES (?,?)", [(name, key) for key in dict.fromkeys(ids)])
        return [row[0] for row in db.execute("SELECT skill FROM saved WHERE username=? ORDER BY rowid", (name,))]
