"""Hosted Skillbound persistence. Local guest mode never connects to Neon."""
import os
from pathlib import Path

import psycopg
from dotenv import dotenv_values
from psycopg.types.json import Jsonb


def urls():
    root = Path(__file__).resolve().parents[1]
    return {**dotenv_values(root / ".env"), **dotenv_values(root / ".env.local"), **os.environ}


def enabled():
    return bool(os.getenv("STUDIO_DEPLOYMENT") and os.getenv("DATABASE_URL"))


def connect():
    return psycopg.connect(os.environ["DATABASE_URL"], connect_timeout=12,
                           prepare_threshold=None, sslmode="require")


def migrate():
    with psycopg.connect(urls()["DATABASE_URL_UNPOOLED"], connect_timeout=15, sslmode="require") as db:
        db.execute(Path(__file__).with_name("schema.sql").read_text(encoding="utf8"))
    print("Neon schema ready: skillbound.members, skillbound.shortlists, skillbound.state")


def member(name, hashed=None, old=None):
    with connect() as db:
        if old is not None:
            db.execute("UPDATE skillbound.members SET password=%s WHERE name=%s AND password=%s",
                       (hashed, name, old))
        elif hashed is not None:
            return bool(db.execute("INSERT INTO skillbound.members VALUES (%s,%s) "
                                   "ON CONFLICT DO NOTHING", (name, hashed)).rowcount)
        else:
            return db.execute("SELECT password FROM skillbound.members WHERE name=%s", (name,)).fetchone()


def shortlist(name, ids):
    with connect() as db:
        if ids is not None:
            unique = list(dict.fromkeys(ids))
            db.execute("INSERT INTO skillbound.shortlists VALUES (%s,%s) ON CONFLICT (username) "
                       "DO UPDATE SET skills=excluded.skills", (name, unique))
            return unique
        row = db.execute("SELECT skills FROM skillbound.shortlists WHERE username=%s", (name,)).fetchone()
        return row[0] if row else []


def read(key):
    with connect() as db:
        row = db.execute("SELECT value FROM skillbound.state WHERE key=%s", (key,)).fetchone()
        return row[0] if row else None


def save(key, value):
    with connect() as db:
        result = db.execute("""
            INSERT INTO skillbound.state AS s VALUES (%s,%s)
            ON CONFLICT (key) DO UPDATE SET value=excluded.value
            WHERE s.key <> 'publication' OR (s.value->>'version')::bigint + 1 =
                  (excluded.value->>'version')::bigint
        """, (key, Jsonb(value)))
        if not result.rowcount:
            from fastapi import HTTPException
            raise HTTPException(409, "Settings changed. Reload before publishing.")


if __name__ == "__main__":
    migrate()
