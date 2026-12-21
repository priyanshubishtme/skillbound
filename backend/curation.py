"""Owner-managed public metadata. Never load code or make requests while publishing."""
import hashlib
import json
import os
import postgres
import re
from pathlib import Path
from typing import Literal

from fastapi import HTTPException
from pydantic import BaseModel, ConfigDict, Field, field_validator


def folder():
    return Path(os.getenv("ACCOUNT_DIR", Path.home() / ".shelfwise"))


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class Batch(Strict):
    category: str = Field(min_length=1, max_length=40, pattern=r"^[\w &+.-]+$")
    keywords: str = Field(default="", max_length=180)
    links: str = Field(default="", max_length=18000)
    limit: int = Field(default=6, ge=0, le=30)


class Template(Strict):
    title: str = Field(min_length=1, max_length=50)
    goal: str = Field(min_length=1, max_length=900)
    method: str = Field(min_length=1, max_length=900)


class Settings(Strict):
    headline: str = Field(default="Start with a task.", min_length=1, max_length=65)
    intro: str = Field(default="Find skills for Claude Code, Cursor or Codex. Check the risks and build a skill you can install.", min_length=1, max_length=180)
    accent: Literal["Honey", "Apricot", "Mint", "Lilac"] = "Honey"
    batches: list[Batch] = Field(default_factory=list, max_length=12)
    templates: list[Template] = Field(default_factory=list, max_length=6)

    @field_validator("templates")
    @classmethod
    def unique_names(cls, templates):
        if len({t.title.lower() for t in templates}) != len(templates):
            raise ValueError("Duplicate prompt name")
        return templates


class Change(Strict):
    version: int = Field(ge=0)
    settings: Settings


def current():
    path = folder() / "publication.json"
    if postgres.enabled():
        state = postgres.read("publication")
    else:
        state = json.loads(path.read_text(encoding="utf8")) if path.exists() else None
    return state or {
        "version": 0, "settings": Settings().model_dump(), "previous": None, "updated": None}


def persist(data):
    if postgres.enabled():
        return postgres.save("publication", data)
    folder().mkdir(mode=0o700, parents=True, exist_ok=True)
    path = folder() / "publication.json"
    temp = path.with_suffix(".tmp")
    temp.write_text(json.dumps(data), encoding="utf8")
    temp.replace(path)


def parse_url(line):
    match = re.fullmatch(
        r"https://(github\.com|(?:www\.)?skills\.sh)/([A-Za-z0-9_-][\w.-]{0,69}/[\w.-]{1,90})(/[\w./-]+)?",
        line, re.ASCII)
    if not match or any(x in ("", ".", "..") for x in line[8:].split("/")):
        raise HTTPException(400, "Use public GitHub or skills.sh links without query strings or credentials.")
    host, repo, path = match.groups()
    parts = (path or "").strip("/").split("/") if path else []
    directory = host != "github.com"
    if directory:
        if len(parts) != 1 or not re.fullmatch(r"[\w-]{1,100}", parts[0]):
            raise HTTPException(400, "Use a skills.sh link containing owner, repository and skill.")
    elif parts:
        if len(parts) < 3 or parts[0] not in ("tree", "blob") or (parts[0] == "blob" and parts[-1] != "SKILL.md"):
            raise HTTPException(400, "Choose a GitHub repository, skill folder or SKILL.md.")
        if parts[-1] == "SKILL.md":
            parts.pop()
        parts = parts[2:]
    name = parts[-1] if parts else repo.split("/")[-1]
    return repo, name, directory


def compose(settings, base):
    rows = dict(base)
    selected = {}
    known = {(r["source"]+"/"+r["name"]).lower(): k for k, r in rows.items() if r.get("url")}
    by_url = {r["url"]: k for k, r in rows.items() if r.get("url")}
    for batch in settings.batches:
        links = list(dict.fromkeys(line.strip().rstrip("/") for line in batch.links.splitlines() if line.strip()))
        if len(links) > 100:
            raise HTTPException(400, "Use up to 100 unique links per collection.")
        for url in links:
            repo, name, directory = parse_url(url)
            fingerprint = hashlib.sha256(url.encode()).hexdigest()
            key = known.get((repo+"/"+name).lower()) if directory else by_url.get(url)
            if not key:
                key = ("directory-" if directory else "import-") + fingerprint
                rows[key] = dict(id=key, name=name, source=repo, url=url, hash=fingerprint,
                                 category=batch.category, route="Admin import", license="Verify upstream",
                                 description=name.replace("-", " ").capitalize()+" from "+repo+". Review before use.")
                by_url[url] = key
                known[(repo+"/"+name).lower()] = key
            rows[key] = dict(rows[key], category=batch.category)
            selected[key] = rows[key]
        terms = [t.strip().lower() for t in batch.keywords.split(",") if t.strip()]
        count = 0
        for key, row in base.items():
            if count >= batch.limit:
                break
            if key in selected or row["category"] != batch.category:
                continue
            if terms and not any(t in (row["name"]+" "+row["description"]).lower() for t in terms):
                continue
            selected[key] = row
            count += 1
    if len(selected) > 300:
        raise HTTPException(400, "Choose at most 300 featured entries across collections.")
    for key in selected:
        rows[key] = dict(rows[key], pinned=True)
    return rows, list(selected)


def directory_changes(before, after):
    added = after.keys() - before.keys()
    removed = before.keys() - after.keys()
    categories = {}
    examples = []
    for key in sorted(added):
        row = after[key]
        category = row["category"]
        categories[category] = categories.get(category, 0) + 1
        if len(examples) < 8:
            examples.append({k: row[k] for k in ("name", "category", "source")})
    return dict(added=len(added), removed=len(removed), categories=categories, examples=examples)
