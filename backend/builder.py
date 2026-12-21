import base64
import io
import json
import re
import secrets
import threading
import time
import zipfile
from collections import OrderedDict
from typing import Annotated

from pydantic import BaseModel, Field, StringConstraints

from catalog import ORIGINALS
from safety import inspect, require, valid_path

Text = Annotated[str, StringConstraints(strip_whitespace=True, max_length=900)]
CACHE = OrderedDict()
LOCK = threading.Lock()


def remember(record):
    ticket = secrets.token_urlsafe(24)
    with LOCK:
        CACHE[ticket] = (time.monotonic(), record)
        while len(CACHE) > 256:
            CACHE.popitem(last=False)
    return ticket


def recall(ticket):
    with LOCK:
        item = CACHE.get(ticket)
    require(item and time.monotonic()-item[0] < 3600, "Scan expired. Scan the source again.", 410)
    return item[1]


def record_scan(item, files):
    name = re.sub("[^a-z0-9-]", "-", item["name"].lower()).strip("-")[:60] or "import"
    valid_path(name)
    report = inspect(files, name)
    record = dict(name=item["name"], source=item["source"], url=item.get("url"),
                  license=item["license"], report=report, key=item.get("id"))
    return dict(**record, ticket=remember(record))


class Build(BaseModel):
    tickets: list[Text] = Field(min_length=1, max_length=5)
    confirmed: list[Text] = Field(default_factory=list, max_length=5)
    name: str = Field(pattern=r"^[a-z0-9]+(-[a-z0-9]+)*$", max_length=60)
    task: Text
    agent: Text = ""
    level: Text = ""
    style: Text = ""
    rule: Text = ""
    tools: Text = ""
    focus: Text = ""
    resolution: Text = ""


def authorize(tickets, confirmed):
    records = {}
    for ticket in tickets:
        row = recall(ticket)
        score = row["report"]["score"]
        require(score < 70, "High-risk sources are blocked.", 403)
        require(score < 30 or ticket in confirmed, "Confirm the medium-risk scan first.", 409)
        records[row["report"]["hash"]] = row
    return list(records.values())


def compose(request, rows):
    valid_path(request.name)
    require(request.task, "Enter the task before building.")
    lines = [
        "---", "name: " + request.name,
        "description: " + json.dumps("Use when asked to " + " ".join(request.task.split())[:500],
                                     ensure_ascii=False), "---", "",
        "# " + request.name.replace("-", " ").title(), "",
        "## Goal", request.task,
    ]
    for title, value in (("Target agent", request.agent), ("Audience experience", request.level),
                         ("Focus", request.focus), ("Style", request.style),
                         ("Permitted connections", request.tools or "None"),
                         ("Never do", request.rule), ("Conflict decision", request.resolution)):
        if value:
            lines.append(f"- {title}: {value}")
    lines += ["", "## Workflow", "1. Confirm required inputs and clarify any missing facts."]
    workflows = [ORIGINALS[r["key"]][2] for r in rows if r["key"] in ORIGINALS]
    if not workflows:
        workflows = [ORIGINALS["task-planner"][2]]
    for n, workflow in enumerate(dict.fromkeys(workflows), 2):
        lines.append(f"{n}. {workflow}")
    lines += ["", "## Checks", "Verify the output against the goal and boundaries.",
              "Distinguish supplied facts from assumptions. State what remains unverified."]
    return "\n".join(lines)


def build(request, model=None):
    rows = authorize(request.tickets, request.confirmed)
    require(all("key" in row for row in rows), "Select source scans only.")
    body = compose(request, rows)
    if len(rows) > 1:
        require(request.resolution, "Specify which workflow takes priority.", 409)
    if model:
        workflow = model("Improve the workflow for this skill. Return plain numbered steps only. "
                         "Do not add tools, executable code or change boundaries.", body)
        body = body.split("## Workflow")[0] + "## Workflow\n" + workflow + "\n\n## Checks\n" + body.rsplit("## Checks", 1)[1]
    require(len(body.splitlines()) < 500, "Shorten the instructions to fewer than 500 lines.")
    sources = ["# Sources", ""]
    for row in rows:
        label = re.sub(r"[^a-zA-Z0-9 ._-]", "-", row["name"])[:100]
        url = row["url"] or "local"
        if row["key"] in ORIGINALS:
            url = "https://github.com/priyanshubishtme/find-skills/blob/HEAD/backend/catalog.py"
        use = "Workflow included" if row["key"] in ORIGINALS else "Reference only. No text reused"
        sources.append(f"- {label} — {url} — {row['license']} — {use}")
    if not any(row["key"] in ORIGINALS for row in rows):
        sources.append("- task-planner — local — CC0-1.0 — Base workflow")
    files = {"SKILL.md": body.encode(), "SOURCES.md": "\n".join(sources).encode()}
    report = inspect(files, request.name)
    ticket = remember(dict(report=report, files=files, name=request.name))
    return dict(task=request.task, rule=request.rule, style=request.style, body=body, sources="\n".join(sources), report=report, ticket=ticket)


def export(ticket, confirmed):
    record = authorize([ticket], [ticket] if confirmed else [])[0]
    require("files" in record, "Build a skill first.")
    output = io.BytesIO()
    with zipfile.ZipFile(output, "w", zipfile.ZIP_DEFLATED) as archive:
        for path, content in record["files"].items():
            archive.writestr(record["name"] + "/" + path, content)
    return base64.b64encode(output.getvalue()).decode()
