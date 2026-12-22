"""Original portable skills and a snapshot of official source metadata."""
import curation
import postgres
import gzip
import hashlib
import json
import re
import sqlite3
import threading
from pathlib import Path

ROOT = Path(__file__).parent
ORIGINALS = {
    "layout-review": ("UI", "Audit a screen for visual hierarchy and accessibility.",
        "Trace the reading order. Measure contrast where values are known. Identify competing actions. Recommend a spacing and type scale. Check keyboard focus and the narrowest layout."),
    "responsive-site": ("Web design", "Plan and build a responsive website with accessible motion.",
        "Map each section to a visitor question. Start with semantic HTML and a mobile layout. Define type, color and spacing tokens. Add motion only with a reduced-motion alternative. Test 375px and 1440px layouts."),
    "journey-map": ("UX", "Map a user journey and remove friction from a flow.",
        "Name the user and their goal. Trace entry, decisions, errors and recovery. Mark inferred behavior. Prioritize one fix per obstacle and define a usability test."),
    "evidence-review": ("Research", "Compare sources and summarize evidence with citations.",
        "Separate the research question into verifiable claims. Prefer dated primary sources. Pair each claim with its source and confidence. Report disagreement and missing evidence."),
    "decision-matrix": ("Problem solving", "Compare options against explicit constraints.",
        "Separate requirements from preferences. Eliminate infeasible options with reasons. Compare the rest on the same criteria. Explain which assumption could reverse the decision."),
    "code-review": ("Coding", "Review code changes for bugs, edge cases and missing tests.",
        "Read the diff and identify expected behavior. Trace empty inputs, invalid states and failure paths. Report reproducible issues with file and line. Suggest the smallest fix and a regression test."),
    "table-audit": ("Data", "Check spreadsheets and datasets for inconsistencies.",
        "Inspect column names, units and types. Count blanks and duplicates. Reconcile totals against the input. Keep the original intact and document every proposed correction."),
    "meeting-notes": ("Writing", "Convert meeting notes into decisions, owners and deadlines.",
        "Separate decisions from proposals. List each action with its owner and deadline. Mark missing details unknown. Preserve names and end with unresolved questions."),
    "campaign-brief": ("Marketing", "Create a campaign brief for a launch.",
        "Identify audience, channel and one measurable objective. Connect each benefit to supplied evidence. Draft three hooks and one call to action. Flag any claim that needs approval."),
    "task-planner": ("Other", "Break a broad task into steps and checks.",
        "Restate the intended result. List inputs, constraints and dependencies. Order steps by dependency. Attach an observable check to each step and flag blockers."),
}


TOPICS = json.loads((ROOT / "research.json").read_text(encoding="utf8"))
for topic in TOPICS:
    ORIGINALS[topic["id"]] = ("Research", topic["title"]+" · "+topic["deliverable"], topic["workflow"])

RESEARCH = re.compile(
    r"(?:^|-)(?:research(?:er)?|literature|academic|arxiv|scholar|semantic-scholar|pubmed|"
    r"bibliography|citation[s]?|meta-analysis|systematic-review|fact-check(?:er|ing)?|"
    r"survey-(?:design|generation|analysis)|competitive-analysis|statistical-analysis|"
    r"experiment-design|data-analysis|patent-search|user-interviews?)(?:-|$)"
)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def original(key):
    category, description, workflow = ORIGINALS[key]
    return f"---\nname: {key}\ndescription: {description}\n---\n\n# {category}\n\n{workflow}\n"


def inventory(leaders=None, directory=None):
    for key, (category, description, _) in ORIGINALS.items():
        yield dict(id=key, name=key, category=category, description=description,
                   source="Original", license="CC0-1.0", route="Local library",
                   tools="No external tools required", hash=digest(original(key).encode()))
    known = set()
    for filename in ("official.json", "community.json", "research_github.json"):
        for row in json.loads((ROOT / filename).read_text(encoding="utf8")):
            known.add((row["source"], row["name"]))
            yield row
    for link in dict.fromkeys((LEADERS if leaders is None else leaders) + (DIRECTORY if directory is None else directory)):
        repo, name = link.rsplit("/", 1)
        if (repo, name) in known:
            continue
        known.add((repo, name))
        fingerprint = digest(link.encode())
        category = next((group for group, words in (
            ("Web design", "wp-block-themes|wp-patterns|ui-ux-pro-max|react|frontend|web-design|css|nextjs"),
            ("UI", "design|animation|ui-|typography"),
            ("Coding", "^wp-|wordpress|testing|debug|review|python|typescript|git-|postgres"),
            ("Writing", "writing|docx|markdown|copywriting"),
            ("Marketing", "seo|marketing|campaign"),
            ("Data", "spreadsheet|xlsx|analytics")
        ) if re.search(words, name)), "Community")
        if RESEARCH.search(name.lower()):
            category = "Research"
        yield dict(id="directory-"+fingerprint, hash=fingerprint, source=repo,
                   category=category, name=name, route="skills.sh directory",
                   description=FEATURES.get(name, f"{name.replace('-', ' ').capitalize()} from {repo}. Verify the repository and scan before use."),
                   license="Verify upstream", url="https://skills.sh/"+link)


def database(items=None):
    db = sqlite3.connect(":memory:", check_same_thread=False)
    db.execute("CREATE VIRTUAL TABLE library USING fts5(id, name, category, description, source)")
    db.executemany("INSERT INTO library VALUES(?,?,?,?,?)", [
        tuple(row[k] for k in ("id", "name", "category", "description", "source"))
        for row in (ITEMS if items is None else items).values()])
    return db


FEATURES = {
    "ui-ux-pro-max": "UI UX Pro Max · Explore design systems, colors, typography and layout patterns.",
    "wp-block-themes": "Design a responsive WordPress block theme with editable templates, navigation and theme.json.",
    "wp-block-development": "Build custom WordPress editor blocks and review block metadata.",
    "wp-plugin-development": "Plan a WordPress plugin, hooks, permissions and testing.",
    "wp-playground": "Run a WordPress blueprint in a temporary test environment.",
    "wp-performance": "Measure WordPress site speed and investigate performance bottlenecks."
}
snapshot = postgres.read("directory") if postgres.enabled() else None
SNAPSHOT_TIME = snapshot["saved"] if snapshot else None
REPORT = snapshot.get("report") if snapshot else None
LEADERS = snapshot["leaders"] if snapshot else json.loads((ROOT / "directory.json").read_text(encoding="utf8"))
DIRECTORY = list(snapshot["links"]) if snapshot else json.loads((ROOT / "sitemap.json").read_text(encoding="utf8"))
DIRECTORY += json.loads((ROOT / "research_links.json").read_text(encoding="utf8"))
del snapshot
BASE = {row["id"]: row for row in inventory()}
def appearance(settings, version):
    return {**settings.model_dump(exclude={"batches"}), "version": version}


def initial_catalog():
    state = curation.current()
    settings = curation.Settings(**state["settings"])
    return (*curation.compose(settings, BASE), appearance(settings, state["version"]))


ITEMS, PICKS, APPEARANCE = initial_catalog()
pinned_ids = set(PICKS)
set_leaders = set(LEADERS)
FEATURED = [ITEMS[k] for k in PICKS] + [row for row in ITEMS.values() if row["id"] not in pinned_ids and (not row["id"].startswith("directory-")
            or row["source"] in {"wordpress/agent-skills", "nextlevelbuilder/ui-ux-pro-max-skill"}
            or row["source"]+"/"+row["name"] in set_leaders)]


def featured_payload():
    return gzip.compress(json.dumps(FEATURED, separators=(",", ":")).encode(), compresslevel=4)


FEATURED_GZIP = featured_payload()


def match_index(rows):
    """Prepare public metadata once so guided answers never leave the browser."""
    data = json.dumps(list(rows.values()), separators=(",", ":")).encode()
    return gzip.compress(data, compresslevel=2)


MATCH_INDEX = match_index(ITEMS)
INDEX = database()
# FastAPI workers share this single in-memory SQLite connection.
_index_lock = threading.Lock()


def search(query):
    words = re.findall(r"[\w]+", query)[:24]
    if not words:
        return FEATURED
    with _index_lock:
        rows = INDEX.execute("SELECT id FROM library WHERE library MATCH ? ORDER BY rank LIMIT 40",
                             (" OR ".join('"' + term + '"*' for term in words),))
        return [ITEMS[key] for key, in rows]


def browse(query, offset=0, category=""):
    terms = list(dict.fromkeys(re.findall(r"[a-z0-9]+", query.lower())))[:10]
    where, params = [], []
    if terms:
        where.append("library MATCH ?")
        params.append(" AND ".join('"'+term+'"*' for term in terms))
    if category:
        where.append("category = ?")
        params.append(category)
    clause = " WHERE "+" AND ".join(where) if where else ""
    with _index_lock:
        total = INDEX.execute("SELECT count(*) FROM library"+clause, params).fetchone()[0]
        order = "rank, rowid" if terms else "rowid"
        rows = INDEX.execute("SELECT id FROM library"+clause+" ORDER BY "+order+" LIMIT 12 OFFSET ?",
                             [*params, offset])
        return dict(total=total, count=len(ITEMS), rows=[ITEMS[key] for key, in rows])


def load_snapshot(data=None):
    """Build an index off-thread, reapplying published collections."""
    global SNAPSHOT_TIME, REPORT
    leaders = data["leaders"] if data else json.loads((ROOT / "directory.json").read_text(encoding="utf8"))
    directory = list(data["links"]) if data else json.loads((ROOT / "sitemap.json").read_text(encoding="utf8"))
    directory += json.loads((ROOT / "research_links.json").read_text(encoding="utf8"))
    rows = {r["id"]: r for r in inventory(leaders, directory)}
    settings = curation.Settings(**curation.current()["settings"])
    if data:
        data["report"] = dict(curation.directory_changes(BASE, rows), saved=data["saved"])
    publish_index(settings, rows, leaders, data=data)
    if data:
        SNAPSHOT_TIME, REPORT = data["saved"], data["report"]
    DIRECTORY[:] = directory
    BASE.clear()
    BASE.update(rows)
    return len(ITEMS)


def publish_index(settings, base=None, leaders=None, publication=None, data=None):
    global INDEX, MATCH_INDEX, FEATURED_GZIP, APPEARANCE
    rows, picks = curation.compose(settings, BASE if base is None else base)
    db = database(rows)
    payload = match_index(rows)
    if data:
        postgres.save("directory", data)
    if publication is not None:
        curation.persist(publication)
    with _index_lock:
        ITEMS.update(rows)
        for key in ITEMS.keys() - rows.keys():
            del ITEMS[key]
        if leaders is None:
            leaders = LEADERS
        LEADERS[:] = leaders

        known = set(leaders)
        pinned = set(picks)
        FEATURED[:] = [rows[k] for k in picks] + [r for r in rows.values() if r["id"] not in pinned and (not r["id"].startswith("directory-")
                       or r["source"] in {"wordpress/agent-skills", "nextlevelbuilder/ui-ux-pro-max-skill"}
                       or r["source"]+"/"+r["name"] in known)]
        INDEX = db
        MATCH_INDEX = payload
        FEATURED_GZIP = featured_payload()
        if publication is not None:
            APPEARANCE = appearance(settings, publication["version"])
        return len(rows)
