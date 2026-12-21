"""Private workshop members. Credentials persist, sessions expire in memory."""
import os
import re
import secrets
import sqlite3
import postgres
from contextlib import closing
from contextvars import ContextVar
from pathlib import Path

import bcrypt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError

principal = ContextVar("session", default="")
HASHER = PasswordHasher()
DUMMY = HASHER.hash(secrets.token_bytes(32)).encode()


def authenticate(name, password, signup, invitation, hosted):
    if not re.fullmatch("[a-z0-9_-]{3,32}", name) or name == "owner":
        return False
    if signup and hosted:
        expected = os.getenv("STUDIO_INVITE", "").encode()
        if len(expected) < 24 or not secrets.compare_digest(expected, invitation.encode()):
            return False
    if not 15 <= len(password.decode()) or len(password) > 72 or b"\0" in password:
        return False
    if postgres.enabled():
        if signup:
            return postgres.member(name, HASHER.hash(password).encode())
        row = postgres.member(name)
        return verify(name, password, row, postgres.member)
    directory = Path(os.getenv("ACCOUNT_DIR", Path.home() / ".shelfwise"))
    directory.mkdir(mode=0o700, parents=True, exist_ok=True)
    with closing(sqlite3.connect(directory / "members.sqlite3")) as db, db:
        db.execute("CREATE TABLE IF NOT EXISTS members (name TEXT PRIMARY KEY, password BLOB NOT NULL)")
        if signup:
            return bool(db.execute("INSERT OR IGNORE INTO members VALUES (?, ?)",
                                   (name, HASHER.hash(password).encode())).rowcount)
        row = db.execute("SELECT password FROM members WHERE name=?", (name,)).fetchone()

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
