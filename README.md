# find-skills

Build a reusable Markdown skill for an AI agent. Start both services below in
separate PowerShell terminals. No token is needed for the core workflow.

| Route | Purpose |
| --- | --- |
| /find | Questionnaire and editable summary |
| /library | Ranked shelf, list and live discovery |
| /scan | Inspect a public GitHub folder, ZIP, local folder or SKILL.md |
| /build | Assemble a skill, rescan and export |
| /test | Three comparisons with manual or optional AI review |
| /prompts | Four original design templates |
| /brief | One-off prompt editor |
| /settings | Optional session-only OpenAI key |

Use workspace tabs to keep selections. Reloading starts a new session.
Try Writing → Meeting notes, then choose meeting-notes, scan, build and download.
Review the generated instructions and attribution before installation.

Change the display name in frontend/config/brand.ts. The book mark is in
frontend/components/Identity.tsx and the tab icon is frontend/app/icon.svg.

## Windows preview

Use PowerShell in the repository folder. This checkout already has dependencies.
On a clean checkout run npm.cmd ci inside frontend first.

```powershell
Set-Location frontend
npm.cmd run build
npm.cmd run start -- -p 3088
```

Open http://127.0.0.1:3088 in Edge. Press Ctrl+C in that terminal to stop it.
For editing use npm.cmd run dev -- -p 3088 instead. Stop the production preview first
before rebuilding in the same folder.

Run npm.cmd test inside frontend after building. The tests use installed
Microsoft Edge, including desktop and phone-sized windows.

## Local Python service

The library, scanner and builder require this service. Use Python 3.12 and Git.
The installed environment on the original PC is in LocalAppData outside the repo.
From the project root, skip the first three install commands if already set up.

```powershell
$venv = "$env:LOCALAPPDATA\Shelfwise-env"
py -3.12 -m venv $venv
& "$venv\Scripts\python.exe" -m pip install -r backend/requirements.txt
& "$venv\Scripts\python.exe" -m pip install -r backend/scanner.txt
& "$venv\Scripts\python.exe" -m pytest backend -q
& "$venv\Scripts\python.exe" backend/check_sample.py
& "$venv\Scripts\python.exe" -m uvicorn app:app --app-dir backend --host 127.0.0.1 --port 8123 --no-proxy-headers --no-access-log --limit-concurrency 24
```

GET http://127.0.0.1:8123/health checks the API. The single-worker
sliding window allows 60 requests per address per minute, including up to
14 writes or live searches. Excess requests
return 429 and Retry-After. Do not put this configuration behind a public proxy.

## Windows scanner check

SkillSpector 2.14.0 completed a local static scan of the meeting-notes sample
on Python 3.12 with zero findings. The smoke test reads JSON from stdout because
the scanner's safe report-file writer does not support this Windows environment.
No AI key is required. This result only describes the bundled sample.

## Security and scope

Keep secrets out of version control. Optional public search credentials belong
in backend/.env only. See backend/.env.example for names. Use read-only access.
Refresh the official metadata with backend/refresh.py and restart the API.
The SQLite full-text index is built from the bundled snapshot at startup.

The ten original workflows and four prompt templates are offered under CC0-1.0.
Third-party skill text is never copied into exports. External sources and uploads
are references only. A build using only references uses the local task planner.
The opt-in OpenAI comparison tests text completions, not an installed agent.
Calls can incur provider charges. Clear your key in Settings when done.

The local service accepts up to 40 UTF-8 files, 128 KB each, 512 KB total.
It refuses incomplete scans, requires confirmation for medium risk and blocks
high risk. Static inspection cannot guarantee safety. Opaque scan handles expire
after one hour or earlier if the bounded in-memory cache fills.

This preview is for one local user. Before public hosting, add TLS, authentication,
account-scoped storage, shared quotas, edge body limits, scanner isolation and a
nonce-based CSP. Keep proxy logs free of credentials. The false-positive review
download records a rationale for a reviewer and cannot bypass a block.
See [the original design plan](docs/roadmap.md) for the scoring policy.

