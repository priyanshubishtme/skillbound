# find-skills

Phase 1 provides the landing page, five-step illustrated walkthrough, FAQ and
a live prompt editor. The editor at /brief and the homepage use the same
component. Preview, copy or save the plain text prompt locally. No token is needed.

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
For editing use npm.cmd run dev instead. Stop the production preview first
before rebuilding in the same folder.

Run npm.cmd test inside frontend after building. The tests use installed
Microsoft Edge, including desktop and phone-sized windows.

## Local Python service

The page works independently of the service. Use Python 3.12 and Git.
The installed environment on the original PC is in LocalAppData outside the repo.
From the project root, skip the first three install commands if already set up.

```powershell
$venv = "$env:LOCALAPPDATA\Shelfwise-env"
py -3.12 -m venv $venv
& "$venv\Scripts\python.exe" -m pip install -r backend/requirements.txt
& "$venv\Scripts\python.exe" -m pip install -r backend/scanner.txt
& "$venv\Scripts\python.exe" -m pytest backend -q
& "$venv\Scripts\python.exe" backend/check_sample.py
& "$venv\Scripts\python.exe" -m uvicorn app:app --app-dir backend --host 127.0.0.1 --no-proxy-headers --no-access-log
```

GET http://127.0.0.1:8000/health is the sole API endpoint. The single-worker
sliding window allows 60 requests per client address per minute. Excess requests
return 429 and Retry-After. Do not put this configuration behind a public proxy.

## Windows scanner check

SkillSpector 2.14.0 completed a local static scan of the meeting-notes sample
on Python 3.12 with zero findings. The smoke test reads JSON from stdout because
the scanner's safe report-file writer does not support this Windows environment.
No AI key is required. This result only describes the bundled sample.

## Security and scope

Keep credentials out of frontend and version control. backend/.env.example
documents future settings only. No search token or third-party connection is
used in Phase 1. The production UI serves local fonts and art. The API rejects
unknown hosts and writes, and has no upload, search or scan routes.
See [the roadmap](docs/roadmap.md) for the proposed risk policy, review process,
discovery fallbacks and remaining public deployment requirements.

