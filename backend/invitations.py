"""One reusable invitation per hosted workshop. Only its digest is persisted."""
import hashlib
import os
import secrets
import time

import postgres


def digest(code):
    return hashlib.sha256(code.encode()).hexdigest()


def current():
    if postgres.enabled():
        with postgres.connect() as db:
            row = db.execute("SELECT digest, expires FROM skillbound.invitation WHERE singleton").fetchone()
        if row:
            return row if row[1] > time.time() else ("", 0)
    legacy = os.getenv("STUDIO_INVITE", "")
    return (digest(legacy), None) if len(legacy.encode()) >= 24 else ("", 0)


def accepts(code):
    expected, _ = current()
    return bool(expected) and secrets.compare_digest(expected, digest(code))


def status():
    expected, expires = current()
    return {"open": bool(expected), "expires": expires}


def change(create):
    code = secrets.token_urlsafe(32) if create else ""
    expires = int(time.time()) + 604800 if create else 0
    with postgres.connect() as db:
        db.execute("""INSERT INTO skillbound.invitation(singleton,digest,expires) VALUES(true,%s,%s)
                      ON CONFLICT(singleton) DO UPDATE SET digest=excluded.digest, expires=excluded.expires""",
                   (digest(code) if create else "", expires))
    return {"open": create, "expires": expires, "code": code}
