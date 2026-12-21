"""Original portable skills and a snapshot of official source metadata."""
import hashlib
import json
import re
import sqlite3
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


def digest(data):
    return hashlib.sha256(data).hexdigest()


def original(key):
    category, description, workflow = ORIGINALS[key]
    return f"---\nname: {key}\ndescription: {description}\n---\n\n# {category}\n\n{workflow}\n"


def inventory():
    for key, (category, description, _) in ORIGINALS.items():
        yield dict(id=key, name=key, category=category, description=description,
                   source="Original", license="CC0-1.0", route="Local library",
                   tools="No external tools required", hash=digest(original(key).encode()))
    known = set()
    for filename in ("official.json", "community.json"):
        for row in json.loads((ROOT / filename).read_text(encoding="utf8")):
            known.add((row["source"], row["name"]))
            yield row
    for link in json.loads((ROOT / "directory.json").read_text(encoding="utf8")):
        repo, name = link.rsplit("/", 1)
        if (repo, name) in known:
            continue
        fingerprint = digest(link.encode())
        category = next((group for group, words in (
            ("Web design", "react|frontend|web-design|css|nextjs"),
            ("UI", "design|animation|ui-|typography"),
            ("Coding", "testing|debug|review|python|typescript|git-|postgres"),
            ("Writing", "writing|docx|markdown|copywriting"),
            ("Marketing", "seo|marketing|campaign"),
            ("Data", "spreadsheet|xlsx|analytics")
        ) if re.search(words, name)), "Community")
        yield dict(id="directory-"+fingerprint, hash=fingerprint, source=repo,
                   category=category, name=name, route="skills.sh leaderboard",
                   description=f"{name.replace('-', ' ').capitalize()} from {repo}. Verify the repository and scan before use.",
                   license="Verify upstream", url="https://skills.sh/"+link)


def database():
    db = sqlite3.connect(":memory:", check_same_thread=False)
    db.execute("CREATE VIRTUAL TABLE library USING fts5(id, name, category, description, source)")
    db.executemany("INSERT INTO library VALUES(?,?,?,?,?)", [
        tuple(row[k] for k in ("id", "name", "category", "description", "source"))
        for row in ITEMS.values()])
    return db


ITEMS = {row["id"]: row for row in inventory()}
INDEX = database()


def search(query):
    words = re.findall(r"[\w]+", query)[:24]
    if not words:
        return list(ITEMS.values())
    rows = INDEX.execute("SELECT id FROM library WHERE library MATCH ? ORDER BY rank",
                         (" OR ".join('"' + term + '"*' for term in words),))
    return [ITEMS[key] for key, in rows]
