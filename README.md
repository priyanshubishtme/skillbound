# Skillbound

[Deploy on Render with Neon Postgres](docs/render.md)

[Workshop guide](frontend/config/workshop.md) · [Deploy privately with Docker and HTTPS](docs/deploy.md) · [Manual tests](docs/manual-tests.md)

Build and inspect reusable skills from goals and approved sources. The library has indexed search, live discovery, ratings and a local skills.sh snapshot refresh. Find offers both guided matches and direct keyword search.

## Update the site from Catalog studio

Open **Settings → Administration** or visit `/admin`. Only the site owner can preview or publish settings and refresh the local index.

For routine updates, click **Update skills now** on the local overview. The report shows the latest fresh check, additions and removals, counts of additions by category and up to eight examples. Cached checks keep the previous report. The category chart counts the current library, including manually added entries. An unchanged total can hide additions offset by removals. To verify an addition, search its name in Library → Full directory or Find → Search index. Guided Find also checks the full index locally on submission. The featured shelf is a smaller selection.

Choose **Draft prompt** on a new listing or enter a technology or task. This uses a local review template with the supplied topic. Edit and preview it before publishing. It does not download third-party prompt instructions.

1. Under **Backup and restore**, use **Export settings** to keep a copy of the current draft. Try **Import settings** with [this starter preset](docs/admin-preset.json). Import replaces the draft. The site changes only after publication.
2. Under **Collections**, select a category. Add comma-separated keywords to match any substring in the skill name or description. Automatic picks take the first 0–30 eligible entries in index order. Leave keywords blank to use the entire category as candidates.
3. Paste public GitHub repository, folder, SKILL.md or skills.sh skill links, one per line. These explicit picks come before automatic picks in each collection. A custom category works with pasted links. Use up to 12 collections, 100 links each and 300 total picks.
4. Add up to six custom **Prompt templates** and edit the **Homepage** welcome card and accent. Treat all content and links as public. Keep private material out of presets.
5. Choose **Preview changes**, check the list and **Publish changes**. Reload the site to see the new shelf, search entries and prompts. **Restore previous draft** loads the last settings for review. Publish again to roll back. Export drafts before leaving the page.

**Update skills now** updates the local directory immediately using the published rules, with a one-hour cache. Refresh is manual. Hosted builds with Neon store updates in Postgres. Other hosted builds use the bundled index. Publishing registers links and metadata without downloading or running skill code. Check availability, permissions and safety before use.

Run one API process with persistent account storage. It holds the current and previous publication. A conflicting revision requires reloading before publishing. Local settings and hosted settings are separate. Transfer settings through the JSON export.

![Skillbound homepage and illustrated workflow](docs/screens/welcome.jpg)

## Screenshots

| Research templates | Full world phishing map |
|---|---|
| ![WebGL gallery of illustrated research plans](docs/screens/research.jpg) | ![World map and country selection](docs/screens/phishing.jpg) |

| Skill directory | Design brief |
|---|---|
| ![Indexed skills and discovery controls](docs/screens/library.jpg) | Describe the design once and export agent.md or SKILL.md from /design. |

[Phone layout](docs/screens/mobile.jpg)

## Use the project

Start both services below in separate PowerShell terminals. No token is needed for the core workflow. Begin in Find. Use **Search index** to search the current snapshot or **Find online** to share the query with public search providers. In Library select an item to rate it for yourself, save a portable selection or inspect it. Continue in Scan for a safety report. Build turns your task and selected sources into a reviewed SKILL.md and ZIP. Test compares and scores answers against your criteria. Research starts with an editable evidence plan, and Prompt templates creates a prompt for an agent.

**Library → skills.sh · Headless import → Refresh skills.sh index** updates the local snapshot. This release includes 19,996 sitemap links and 165 leaderboard links. After combining sources and removing duplicates, 20,059 listings are indexed, including 328 research listings. Live discovery streams public search results. Save results JSON exports the matches. Personal ratings stay in this browser profile.

Recreate these screenshots with `node capture.mjs` from frontend while the preview runs on port 3091.

| Route | Purpose |
| --- | --- |
| /guide | Matching formula, scanning, building, prompts and WordPress exercise |
| /find | Questionnaire, ranked matches and selection |
| /library | Ranked shelf, paginated directory and live discovery |
| /reports | Explore five phishing and cybersecurity measures, compare 249 locations and download the source CSV |
| /scan | Inspect a public GitHub folder, ZIP, local folder or SKILL.md |
| /build | Create from scratch or blend approved sources, rescan and export |
| /test | Three comparisons with manual or optional AI review |
| /design | Plan multiple pages, reorder sections, preview phone layouts, restore JSON or build a skill with the complete Markdown brief |
| /research | Eighteen illustrated topics and 34 pinned GitHub workflows, plan exports and skill generation |
| /prompts | Curved gallery with thirteen templates, sixteen techniques and four prompt layouts |
| /brief | Prompt editor with full preview and ten fields |
| /settings | Member login, saved shortlist and temporary OpenAI key |

Use workspace tabs to keep selections. Reloading clears drafts, in-memory API keys and unsaved selections. Signed-in users can save and restore a shortlist of up to five catalog IDs in Settings. Local guest access needs no account. See [deployment guidance](docs/deploy.md) for hosted invitations.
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
The SQLite full-text index is built from the bundled snapshot at startup. The featured shelf and directory are separate views. The featured subset loads with the workspace. GET /api/directory?q=wordpress&offset=0 returns up to 12 entries. GET /api/live?q=wordpress streams provider updates. See [skills.sh terms](https://www.skills.sh/terms) and [API reference](https://www.skills.sh/docs/api). The versioned API uses a server-side Vercel OIDC token. The public GitHub repository fallback also works without a token.

The [research collection](backend/research.json) supplies eighteen original plans. Thirty-four revision-pinned research and related workflows are listed in [research_github.json](backend/research_github.json). The Research category combines originals, curated entries and [directory links](backend/research_links.json). Match counts change as the snapshot refreshes. A link does not imply permission to reuse a skill.

The [WordPress example](docs/manual-tests.md#wordpress-playground) includes a reproducible block theme blueprint and browser renders. Use Prompt templates → WordPress bakery → Use example → Use task in builder to create the related agent skill. Check Include a personalized TESTS.md to package a test plan.

The original workflows in backend/catalog.py and backend/research.json and the initial seven prompt templates are offered under CC0-1.0.
The builder recognizes full standard grants for MIT, Apache-2.0, BSD-2-Clause,
BSD-3-Clause, ISC, 0BSD and CC0-1.0. Missing, conflicting or unsupported terms
keep a source reference-only. A label alone is insufficient. Check attribution
and the actual terms yourself before distributing a generated skill.
The license fingerprints come from SPDX license-list-data text files and can be
regenerated with backend/generate_grants.py and a local copy of its text directory.

The builder selects up to three relevant prose passages by default. Edit these
selections before building. Fenced examples and commands are excluded from
automatic selection. Duplicate lines are removed. The archive includes adapted
source line numbers, URL, license and applicable notice files. When no contributions
remain, the task planner provides a fallback. Third-party text does not enter
the optional model merge. The final assembled folder is scanned before export.
Optional AI comparisons send the completed text to the configured model provider.
They compare text completions, not installed agents.

Use the illustrated workshop menu to switch tools without losing the current
draft. On a phone open All tools. Page refresh clears selections and the API key.

The service accepts up to 40 UTF-8 files of 128 KB each, capped at 512 KB total.
Incomplete inspections fail closed. High risk blocks reuse and medium risk
requires confirmation. Scan handles expire after one hour or earlier on eviction.

The map is derived from Natural Earth boundaries via world-atlas 110m.
The network panel lists domains found in text, not observed or geolocated traffic.

For the live two-source browser test, set TEST_PUBLIC_SOURCES=1 and run npm.cmd test.
For an existing preview, set BASE_URL to the running site before testing.
The isolated development preview uses port 3091 and STUDIO_API_PORT=8124.
The public leaderboard is indexed by [a headless refresh job](scripts/refresh_directory.py). See [refresh instructions](docs/deploy.md#refresh-discovery). Directory entries are unverified until their GitHub sources resolve and pass inspection. The library includes a separate opt-in live search.

Prompt techniques draw on [Anthropic’s agent workflow guide](https://www.anthropic.com/engineering/building-effective-agents) and [OpenAI’s prompting guide](https://developers.openai.com/api/docs/guides/prompt-engineering/). Templates produce instructions for an agent. They do not provision tools or execute external agents.

The shared scan and test illustration highlights India using the simplified [DataMeet composite boundary](https://github.com/datameet/maps/tree/master/Country) (CC0), including the full Indian claim in Kashmir. The numbered stops illustrate workflow steps only.

## How to use the workspace

The [workshop guide](frontend/config/workshop.md) is also available at /guide. The two galleries use Three.js with WebGL 2 and a grid fallback. Prompt templates produce instructions. Research produces an evidence plan and can seed a skill build.

POST /api/instructions resolves a source through the bounded importer and checks the reuse grant. Originals download as Markdown. Supported external sources include only instructions, source attribution and notices. This path does not run SkillSpector, authorize any build or include scripts. Treat the text as untrusted. POST /api/scan and the final build check remain separate.

The [country explorer](docs/phishing.md) compares [249 locations](frontend/public/world-report.csv) across five measures. Phishing Army covers 244 country-code endings, ITU reports 194 readiness tiers and Interisle covers 101 mapped endings. Kaspersky publishes ten encounter rates in each annual table. Missing values are separate from zero. Coordinates are from the MIT-licensed [world-country centroids dataset](https://github.com/gavinr/world-countries-centroids).

Run browser tests serially against the local preview with one worker. When exercising live sources, allow the API rate window to reset between groups of tests. Keep the same limits in production.

### Member access

Open Admin as the owner and expand Member access. Search by username, then choose Disable to end that member’s sessions on this server and prevent new logins. Enable restores sign-in without deleting saved work. Member access is independent of invitations. The owner account is excluded.

Local accounts use SQLite. Hosted installations use the existing Neon connection. Apply backend/schema.sql with the migration role before rollout if the runtime role cannot create tables in the skillbound schema. The first access change creates disabled_members when needed. Run one server process for immediate in-memory session revocation.
