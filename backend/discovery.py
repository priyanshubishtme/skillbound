import json
import os
import re
import subprocess
import tempfile
import sys
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
from urllib.parse import quote, unquote

import httpx
from dotenv import load_dotenv
from fastapi import HTTPException

from catalog import ITEMS, ROOT, original, search
from reuse import LICENSE, NOTICE
from safety import LIMIT, require, valid_path, validate

load_dotenv(ROOT / ".env")
REPO = r"[A-Za-z0-9_-][A-Za-z0-9_.-]{0,70}/[A-Za-z0-9_-][A-Za-z0-9_.-]{0,90}"


def read(url, cap, token=None, params=None):
    headers = {"Authorization": "Bearer " + token} if token else {}
    with httpx.stream("GET", url, headers=headers, params=params, timeout=12) as response:
        require(response.status_code == 200, f"Source returned HTTP {response.status_code}.", 502)
        data = bytearray()
        for chunk in response.iter_bytes(16384):
            data.extend(chunk)
            require(len(data) <= cap, "Remote response exceeds the size limit.")
        return bytes(data)


def github(endpoint, params=None, public_only=False):
    return json.loads(read("https://api.github.com/" + endpoint, 4_000_000,
                           None if public_only else os.getenv("GITHUB_TOKEN"), params))


def parse_link(link):
    link = link.strip().split("?", 1)[0].split("#", 1)[0]
    if link.startswith("https://raw.githubusercontent.com/"):
        pieces = link.split("/", 5)
        require(len(pieces) == 6, "Invalid GitHub raw URL.")
        link = "https://github.com/" + "/".join(pieces[3:5]) + "/blob/" + pieces[5]
    match = re.fullmatch(rf"https://github\.com/({REPO})(?:/(?:tree|blob)/([\w.-]+)/(.+))?",
                         link.strip().rstrip("/"))
    require(match, "Use a public GitHub repository or skill folder URL.")
    repo, revision, path = match.groups()
    path = unquote(path or "").removesuffix("SKILL.md").rstrip("/")
    if path:
        valid_path(re.sub(r"^\.(claude|agents|codex)/skills/", r"\1/skills/", path).replace("skills/.curated/", "skills/curated/", 1).replace("skills/.system/", "skills/system/", 1))
    require(revision not in (".", ".."), "Invalid revision.")
    return repo, revision or "HEAD", path


@lru_cache(maxsize=12)
def tree(repo, revision):
    require(re.fullmatch(REPO, repo), "Invalid public repository.")
    result = github(f"repos/{repo}/git/trees/{revision}", {"recursive": 1}, True)
    require(not result["truncated"], "Repository listing incomplete. Upload the skill ZIP.")
    return result["sha"], result["tree"]


def locate(link):
    repo, revision, path = parse_link(link)
    sha, items = tree(repo, revision)
    prefix = path + "/" if path else ""
    choices = []
    for entry in items:
        filename = entry["path"]
        if not filename.startswith(prefix) or filename.split("/")[-1] != "SKILL.md":
            continue
        if filename == prefix+"SKILL.md":
            return []
        choices.append(dict(name=filename[:-9], url=f"https://github.com/{repo}/tree/{sha}/{filename[:-9]}"))
    require(choices, "No SKILL.md found at that public GitHub location.")
    return choices[:100]


def resolve_directory(item):
    repo, name = item["source"], item["name"]
    revision, files = tree(repo, "HEAD")
    candidates = [f["path"] for f in files if f["type"] == "blob"
                  and f["path"].split("/")[-1] == "SKILL.md"]
    paths = [p for p in candidates if p.endswith("/"+name+"/SKILL.md") or
             (p == "SKILL.md" and repo.split("/")[-1] == name)]
    if len(paths) != 1:
        # Directory slugs can differ from folder names. Verify the declared name.
        paths = []
        for path in sorted(candidates, key=lambda p: (-sum(t in p for t in name.split("-")),len(p)))[:4]:
            raw = read(f"https://raw.githubusercontent.com/{repo}/{revision}/"+quote(path), 128000)
            header = raw.decode("utf-8-sig").split("---", 2)
            if len(header) == 3 and re.search(r"(?m)^name:\s*['\"]?"+re.escape(name)+r"['\"]?\s*$", header[1]):
                paths.append(path)
    require(len(paths) == 1, "No unique skill folder found. Open the source and import its GitHub folder or ZIP.")
    return f"https://github.com/{repo}/blob/{revision}/{paths[0]}"


def fetch(key, link, *, instructions_only=False):
    if key in ITEMS:
        item = ITEMS[key]
        if not item.get("url"):
            return item, {"SKILL.md": original(key).encode()}
        link = resolve_directory(item) if key.startswith("directory-") else item["url"]
    repo, revision, path = parse_link(link)
    sha, entries = tree(repo, revision)
    prefix = path + "/" if path else ""
    blobs = [i for i in entries if i["type"] != "tree" and i["path"].startswith(prefix)]
    require(any(i["path"] == prefix+"SKILL.md" for i in blobs),
            "Choose a folder containing SKILL.md, or upload the skill directly.")
    omitted = 0
    if instructions_only:
        original_count = len(blobs)
        blobs = [b for b in blobs if b["path"] == prefix+"SKILL.md" or
                 LICENSE.fullmatch(b["path"][len(prefix):]) or NOTICE.fullmatch(b["path"][len(prefix):])]
        omitted = original_count - len(blobs)
    require(len(blobs) <= 40 and all(i["mode"] in ("100644", "100755") and
            i["size"] <= 128000 for i in blobs) and sum(i["size"] for i in blobs) <= LIMIT,
            "Folder too large or includes links. Choose a smaller text-only skill.")

    def download(entry):
        name = entry["path"][len(prefix):]
        valid_path(name)
        data = read(f"https://raw.githubusercontent.com/{repo}/{sha}/" +
                    quote(entry["path"]), entry["size"])
        require(len(data) == entry["size"], "Incomplete file.")
        return name, data

    with ThreadPoolExecutor(max_workers=4) as pool:
        files = validate(dict(pool.map(download, blobs)))
    # Resolve nearest explicit terms at the same immutable revision.
    inherited = not any(LICENSE.fullmatch(k) for k in files)
    if path:
        folders = path.split("/")
        for depth in reversed(range(len(folders))):
            parent = "/".join(folders[:depth])
            start = parent+"/" if parent else ""
            for entry in entries:
                if entry["type"] == "tree" or not entry["path"].startswith(start):
                    continue
                leaf = entry["path"][len(start):]
                if not ((inherited and LICENSE.fullmatch(leaf)) or NOTICE.fullmatch(leaf)):
                    continue
                require(entry["mode"] in ("100644", "100755") and entry["size"] <= 64000,
                        "Cannot validate repository terms.")
                terms_key = leaf if LICENSE.fullmatch(leaf) else f"notice-{depth}-{leaf}"
                files[terms_key] = read(f"https://raw.githubusercontent.com/{repo}/{sha}/"+
                                  quote(entry["path"]), entry["size"])
            inherited = not any(LICENSE.fullmatch(k) for k in files)
    validate(files)
    return dict(name=ITEMS[key]["name"] if key in ITEMS else (path or repo).split("/")[-1], source=repo,
                url=f"https://github.com/{repo}/tree/{sha}/{path}" if path else f"https://github.com/{repo}/blob/{sha}/SKILL.md",
                license="Link only", omitted=omitted), files


def event(message, rows=()):
    return json.dumps(dict(message=message, rows=list(rows))) + "\n"


def entry(repo, revision, path, route, fingerprint):
    name = path.split("/")[-1] if path else repo.split("/")[-1]
    return dict(id="remote-" + fingerprint, name=name, category="Community",
                description=f"Inspect {name} in {repo} before using it.", hash=fingerprint,
                source=repo, route=route, license="Link only",
                url=f"https://github.com/{repo}/tree/{revision}/{path}" if path
                else "https://github.com/" + repo)


def clone_matches(query):
    repo = "vercel-labs/agent-skills"
    with tempfile.TemporaryDirectory() as directory:
        def git(*args):
            return subprocess.check_output(["git", *args], cwd=directory, timeout=22,
                                           stderr=subprocess.DEVNULL, text=True)
        git("clone", "--bare", "--depth=1", "--filter=blob:none",
            "https://github.com/" + repo + ".git", "index")
        sha = git("-C", "index", "rev-parse", "HEAD").strip()
        for line in git("-C", "index", "ls-tree", "-r", "HEAD").splitlines():
            meta, path = line.split("\t", 1)
            if path.endswith("/SKILL.md") and query.lower() in path.lower():
                yield entry(repo, sha, path[:-9], "Git clone", meta.split()[-1])


def public_matches(query):
    response = github("search/repositories", {
        "q": query+" agent skills is:public archived:false",
        "per_page":5}, public_only=True)
    terms = set(re.findall(r"[a-z0-9]+", query.lower()))

    def inspect_repo(repo):
        source = repo["full_name"]
        try:
            sha, files = tree(source, "HEAD")
        except (httpx.HTTPError, HTTPException, ValueError, KeyError):
            return []
        matches = []
        for f in files:
            path = f["path"]
            if path.split("/")[-1] != "SKILL.md" or f["type"] != "blob":
                continue
            text = (source+"/"+path).lower()
            score = sum(term in text for term in terms)
            if not score and matches:
                continue
            row = entry(source, sha, path[:-9], "GitHub repository search", f["sha"])
            row.update(description=(repo.get("description") or row["description"])[:300],
                       stars=repo["stargazers_count"], updated=repo["pushed_at"][:10])
            matches.append((score,row))
        return [row for _,row in sorted(matches,key=lambda pair:-pair[0])[:3]]

    with ThreadPoolExecutor(max_workers=3) as pool:
        return [row for rows in pool.map(inspect_repo,response["items"]) for row in rows]


_preview_lock = threading.Lock()
_preview_until = 0
_preview_links = None


def leaderboard_preview(query):
    """Share the public page between searches. No user text goes to the crawler."""
    global _preview_until, _preview_links
    hosted = bool(os.getenv("STUDIO_DEPLOYMENT"))
    mode = "HTML reader" if hosted else "headless browser"
    if not _preview_lock.acquire(blocking=False):
        yield event("skills.sh refresh in progress. Saved matches remain available.")
        return
    try:
        cached = time.monotonic() < _preview_until
        if not cached:
            yield event(f"Reading the skills.sh leaderboard with the {mode}…")
            command = [sys.executable, str(ROOT.parent / "scripts/refresh_directory.py"), "--preview"]
            if hosted:
                command.append("--json")
            try:
                raw = subprocess.run(command, capture_output=True, timeout=24, check=True)
                _preview_links = json.loads(raw.stdout)
                _preview_until = time.monotonic() + 900
            except (OSError, subprocess.SubprocessError, ValueError):
                _preview_links = None
                _preview_until = time.monotonic() + 90
        if _preview_links is None:
            yield event("skills.sh leaderboard unavailable. Using saved directory and other providers.")
            return
        links = set(_preview_links)
    finally:
        _preview_lock.release()
    terms = re.findall(r"[a-z0-9]+", query.lower())
    matches = []
    for item in list(ITEMS.values()):
        link = item["source"] + "/" + item["name"]
        if link in links and terms and all(t in link.lower() for t in terms):
            matches.append(dict(item, route="skills.sh leaderboard"))
    origin = "recent snapshot" if cached else mode
    yield event(f"skills.sh · {origin} · {len(links)} links checked · {len(matches)} matching indexed skills", matches)


def discover(query):
    cached = search(query)
    yield event(f"{len(cached)} cached matches", cached)
    yield from leaderboard_preview(query)
    found = []
    if os.getenv("GITHUB_TOKEN"):
        yield event("Searching public GitHub code for SKILL.md…")
        try:
            result = github("search/code", {"q": query + " filename:SKILL.md is:public", "per_page": 12})
            rows = [entry(i["repository"]["full_name"], "HEAD", i["path"][:-9],
                          "GitHub search", i["sha"]) for i in result["items"]
                    if not i["repository"]["private"] and not i["repository"].get("visibility") == "internal" and i["path"].split("/")[-1] == "SKILL.md"]
            found = rows
            yield event(f"{len(rows)} public GitHub matches", rows)
        except Exception:
            yield event("GitHub search unavailable. Check token or quota.")
    else:
        yield event("Using public GitHub search. Full code search needs a server token.")
    if not found:
        yield event("Checking public GitHub repositories for SKILL.md files…")
        try:
            found = public_matches(query)
            yield event(f"{len(found)} skills located in public repositories", found)
        except (httpx.HTTPError, HTTPException, ValueError, KeyError):
            yield event("GitHub search unavailable or rate limited. Showing cached results.")
    yield event("Checking the Vercel Labs repository…")
    try:
        rows = list(clone_matches(query))
        yield event(f"Vercel Labs · {len(rows)} matches via git clone", rows)
    except Exception:
        yield event("Clone unavailable.")

    if token := os.getenv("VERCEL_OIDC_TOKEN") or os.getenv("VERCEL_TOKEN"):
        yield event("Checking the skills.sh API…")
        try:
            data = json.loads(read("https://skills.sh/api/v1/skills/search", 300000,
                                   token, {"q": query, "limit": 5}))
            for item in data.get("skills", data.get("data", [])):
                repo = item["source"]
                if not re.fullmatch(REPO, repo):
                    continue
                sha, listing = tree(repo, "HEAD")
                for file in listing:
                    if file["path"].endswith("/" + (item.get("slug") or item.get("skillId") or item["name"]) + "/SKILL.md"):
                        yield event("Directory match", [entry(repo, sha, file["path"][:-9],
                                                             "skills.sh API", file["sha"])])
        except Exception:
            yield event("Directory API unavailable.")
    else:
        yield event("Optional Vercel API token absent.")
    yield event("You can also import a GitHub link or upload a ZIP.")
