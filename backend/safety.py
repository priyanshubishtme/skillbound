"""Bounded text imports and static inspection. No imported code is run."""
import io
import json
import os
import re
import stat
import subprocess
import sys
import tempfile
import threading
import zipfile
from datetime import datetime, timezone
from pathlib import Path

from fastapi import HTTPException

from catalog import digest

LIMIT = 512_000
SCANNERS = threading.BoundedSemaphore(1 if os.getenv("RENDER") else 2)
RULES = [
    ("high", r"\b(?:chmod\s+(?:-R\s+)?777|Set-ExecutionPolicy\s+(?:Bypass|Unrestricted))\b",
     "A command weakens file or script protections. Check its scope."),
    ("high", r"\b(?:powershell|pwsh)(?:\.exe)?\b.{0,120}\s-(?:enc|encodedcommand)\s+\S+",
     "An encoded shell command obscures what will run."),
    ("medium", r"(?:display\s*:\s*none|visibility\s*:\s*hidden|<[^>]{1,100}\shidden>)",
     "Hidden HTML may conceal instructions. Compare the source and rendered text."),
    ("medium", r"\b(?:verify\s*=\s*False|NODE_TLS_REJECT_UNAUTHORIZED\s*=\s*0|curl\s+--insecure)\b",
     "Certificate verification may be disabled. Confirm the intended connection."),
    ("high", r"ignore (?:all |any )?(?:prior|previous|system|above) instructions|bypass .{0,16}safeguards",
     "An instruction tries to override earlier rules."),
    ("high", r"(curl|wget).{0,250}\|\s*(sudo\s+)?(bash|sh|zsh)|invoke-expression",
     "Downloaded content could run as a command."),
    ("high", r"\.ssh[/\\]|id_rsa|(?:read|send|dump|print|upload|cat) .{0,45}(\.env\b|secrets?|api[_ -]?key|tokens?)",
     "An instruction may expose private credentials."),
    ("high", r"[\u200b-\u200f\u202a-\u202e\u2060-\u206f]|[A-Za-z0-9+/]{160,}={0,2}",
     "Hidden characters or a long encoded block need review."),
    ("medium", r"\b(curl |wget |fetch\(|requests\.(post|get)\(|invoke-webrequest)",
     "A network request could send data outside the workspace."),
    ("medium", r"\b(?:pip3?|npm) install [a-zA-Z0-9_-]+(?:\s|$)",
     "The dependency version may change between installs."),
]


def require(ok, message, status=400):
    if not ok:
        raise HTTPException(status, message)


def valid_path(path):
    require(len(path) <= 150 and len(path.split("/")) <= 7, "Path too long.")
    for part in path.split("/"):
        require(re.fullmatch(r"[a-zA-Z0-9_][a-zA-Z0-9_. -]{0,79}", part)
                and not part.endswith((" ", "."))
                and not re.match(r"(?i)^(con|aux|nul|prn|lpt\d|com\d)(\.|$)", part),
                "Unsafe path or unsupported filename.")


def validate(files):
    require(all("/SKILL.md" not in k for k in files), "Scan one skill at a time.")
    require(0 < len(files) <= 40 and sum(map(len, files.values())) <= LIMIT,
            "Use at most 40 files and 512 KB.", 413)
    require(len(set(k.casefold() for k in files)) == len(files), "Duplicate filenames.")
    require("SKILL.md" in files and files["SKILL.md"].strip(), "Missing SKILL.md.")
    for path, data in files.items():
        valid_path(path)
        require(len(data) <= 128000 and b"\0" not in data, "Only text files up to 128 KB.")
        try:
            text = data.decode("utf8")
            if path == "SKILL.md":
                require(text.startswith("---") and re.search(r"(?m)^name:\s*\S", text)
                        and re.search(r"(?m)^description:\s*\S", text),
                        "SKILL.md needs name and description in its frontmatter.")
        except UnicodeError:
            raise HTTPException(400, "Binary or non-UTF8 file. Scan blocked.")
    return files


def unpack(data):
    require(len(data) <= LIMIT, "Upload too large.", 413)
    try:
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            entries = archive.infolist()
            require(len(entries) <= 60 and sum(i.file_size for i in entries) <= LIMIT,
                    "Archive expansion limit exceeded.", 413)
            files = {}
            for item in entries:
                path = item.filename.rstrip("/")
                valid_path(path)
                require(not stat.S_ISLNK(item.external_attr >> 16)
                        and item.file_size <= 128000 and item.compress_type in (0, 8)
                        and item.file_size <= 100 * max(1, item.compress_size)
                        and not item.flag_bits & 1 and path not in files,
                        "Unsafe or duplicate archive entry.")
                if not item.is_dir():
                    files[path] = archive.read(item)
            roots = [p[:-8] for p in files if p.split("/")[-1] == "SKILL.md"]
            require(len(roots) == 1 and all(p.startswith(roots[0]) for p in files),
                    "Upload one skill folder with its SKILL.md.")
            return validate({p[len(roots[0]):]: v for p, v in files.items()})
    except (zipfile.BadZipFile, ValueError, EOFError, RuntimeError, OSError):
        raise HTTPException(400, "Invalid ZIP file.")


def local_rules(files):
    for path, data in files.items():
        for number, line in enumerate(data.decode().splitlines(), 1):
            for level, pattern, explanation in RULES:
                if re.search(pattern, line, re.I):
                    yield dict(file=path, line=number, level=level, reason=explanation)


def inspect(files, name):
    validate(files)
    require(SCANNERS.acquire(blocking=False), "Scanner busy. Retry shortly.", 429)
    try:
        with tempfile.TemporaryDirectory() as work:
            folder = Path(work) / name
            for path, data in files.items():
                dest = folder / path
                dest.parent.mkdir(parents=True, exist_ok=True)
                dest.write_bytes(data)
            cli = Path(sys.executable).with_name("skillspector.exe" if os.name == "nt" else "skillspector")
            env = {k: v for k, v in os.environ.items() if k.upper() in {
                "PATH", "SYSTEMROOT", "TEMP", "TMP", "WINDIR", "LOCALAPPDATA"}}
            result = subprocess.run([str(cli), "scan", str(folder), "--no-llm", "--format", "json"],
                                    cwd=work, capture_output=True, timeout=55,
                                    env={**env, "PYTHONUTF8": "1"})
            report = json.loads(result.stdout)
    except (ValueError, OSError, subprocess.TimeoutExpired):
        raise HTTPException(503, "Static inspection failed. Nothing can be exported.")
    finally:
        SCANNERS.release()
    complete = report.get("analysis_completeness", {})
    inspected = int(complete.get("fully_inspected_files") or 0)
    missing = any(entry.get("reason_code") == "reference_missing"
                  for entry in complete.get("ledger_exceptions", []) if isinstance(entry, dict))
    coverage = f"{inspected} of {len(files)} files fully inspected."
    note = " Some local references could not be resolved." if missing else ""
    require(inspected >= len(files) and report.get("execution_successful") and complete.get("is_complete")
            and not report.get("suppressed_count"), "Incomplete scan. Export blocked. " + coverage + note, 422)
    findings = list(local_rules(files))
    for issue in report["issues"]:
        level = str(issue.get("severity", "high")).lower()
        location = issue.get("location") or {}
        findings.append(dict(level=level, file=Path(str(location.get("file") or issue.get("file_path") or "SKILL.md")).name,
                             line=location.get("start_line") or issue.get("line_number") or issue.get("line"),
                             reason=str(issue.get("explanation") or issue.get("message") or issue.get("description")
                                        or issue.get("rule_id") or "Review flagged instruction.")[:320]))
    unique = list({json.dumps(f, sort_keys=True): f for f in findings}.values())
    weights = {"info": 0, "low": 10, "medium": 30, "high": 70, "critical": 95}
    unique.sort(key=lambda f: weights.get(f["level"], 70), reverse=True)
    score = max([weights.get(f["level"], 70) for f in unique] or [0])
    score = min(100, score + min(20, max(0, len(unique)-1)*5))
    fingerprint = digest(json.dumps({p: digest(v) for p, v in files.items()}, sort_keys=True).encode())
    hosts = {m.lower() for data in files.values()
             for m in re.findall(r"https?://([a-zA-Z0-9.-]{1,180})", data.decode(), re.I)
             if "." in m}
    return dict(coverage=coverage, caveat=note.strip(), inventory=sorted(files), hosts=sorted(hosts)[:30], score=score, findings=unique[:60], count=len(unique), hash=fingerprint,
                scanned=datetime.now(timezone.utc).isoformat(), files=len(files))
