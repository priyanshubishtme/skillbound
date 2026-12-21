"""Recognize complete permissive grants. Names and badges alone are not evidence."""
import json
import re
from pathlib import Path

from catalog import digest, ORIGINALS

LICENSE = re.compile(r"(?i)^(?:licen[sc]e|copying)(?:\.(?:txt|md))?$")
NOTICE = re.compile(r"(?i)^(?:notice-\d+-)?(?:notice|authors|copyright|attribution)(?:\.(?:txt|md))?$")
PRINTS = Path(__file__).with_name("grants.json")


def canonical(text):
    text = text.lstrip("\ufeff").replace("https://www.apache.org/licenses/",
                                         "http://www.apache.org/licenses/")
    text = re.sub(r"(?im)^(?:#*\s*)?(?:the )?(?:mit|isc|bsd [23]-clause) license(?: \(mit\))?\s*$", "", text)
    text = re.sub(r"(?i)^\s*(?:(?:copyright |©)[^\n]*\n\s*)+", "", text)
    text = text.replace("“", '"').replace("”", '"').replace("’", "'")
    text = text.lower().replace("don\\'t", "don't")
    if text.strip().startswith("apache license"):
        text = re.sub(r"(?im)^\s*Copyright (?:19|20)\d{2} [^\n]{1,120}$",
                      "\nCopyright [yyyy] [name of copyright owner]", text)
    return " ".join(text.lower().split())


def recognize(text):
    grant = json.loads(PRINTS.read_text(encoding="utf8")).get(digest(canonical(text).encode()))
    if grant and grant not in ("Apache-2.0", "CC0-1.0"):
        if not re.search(r"(?im)^\s*(?:copyright |©).{3,}", text):
            return None
    return grant


def rights(item, files):
    if item.get("id") in ORIGINALS:
        return "CC0-1.0", {}
    candidates = [k for k in files if LICENSE.fullmatch(k)]
    if len(candidates) != 1:
        return "Reference only", {}
    terms = files[candidates[0]].decode()
    if re.search(r"(?i)non-commercial|no derivatives|do not redistribute|proprietary|additional restrictions", terms):
        return "Reference only", {}
    grant = recognize(terms)
    if not grant:
        return "Reference only", {}
    raw = files["SKILL.md"].decode()
    head = raw.split("---", 2)[1]
    values = re.findall(r"(?im)^\s*license:\s*(.+)$", head)
    values += re.findall(r"(?im)SPDX-License-Identifier:\s*(.+)$", raw)
    for value in values:
        value = value.strip(" '\"\t\r").lower()
        if value not in (grant.lower(), candidates[0].lower(), "see "+candidates[0].lower(),
                         "complete terms in "+candidates[0].lower()):
            return "Reference only", {}
    if re.search(r"(?i)non-commercial|no derivatives|do not redistribute|proprietary", raw):
        return "Reference only", {}
    notices = {k: v for k, v in files.items() if LICENSE.fullmatch(k) or NOTICE.fullmatch(k)}
    credits = [line for line in raw.splitlines() if re.search(r"(?i)copyright|©|^author:", line)]
    if credits:
        notices["credits.txt"] = "\n".join(credits).encode()
    return grant, notices


def passages(data):
    """Plain prose only. Never run or retrieve examples, commands or referenced files."""
    lines = data.decode().splitlines()
    body = False
    fenced = False
    heading = "Workflow"
    seen = set()
    for n, line in enumerate(lines[1:], 2):
        line = line.strip()
        if not body:
            body = line == "---"
            continue
        if line.startswith(("\x60\x60\x60", "~~~")):
            fenced = not fenced
            continue
        if fenced or not line:
            continue
        if line.startswith("#"):
            heading = line.strip("# ")[:70]
            continue
        if re.search(r"https?://|<|>|\]\(|\x60|\||\$\(|\b(?:curl|wget|sudo|powershell|npm)\b", line, re.I):
            continue
        line = re.sub(r"^(?:[-*+]|\d+[.)])\s+", "", line).replace("**", "")
        if not 32 <= len(line) <= 550 or line.lower() in seen:
            continue
        seen.add(line.lower())
        yield dict(id=str(n), title=heading, text=line)
        if len(seen) >= 45:
            return


def recommend(parts, task):
    words = set(re.findall(r"\w{4,}", task.lower()))
    def rank(part):
        tokens = set(re.findall(r"\w{4,}", (part["title"]+" "+part["text"]).lower()))
        return len(words & tokens)*5 + bool(tokens & {"check", "test", "verify", "review", "ensure"})
    return sorted(parts, key=rank, reverse=True)[:3]
