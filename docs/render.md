# Deploy Skillbound on Render with Neon

Use one Docker web service and an existing Neon Postgres branch. Render terminates TLS. Users sign in to Skillbound, which keeps sessions and temporary scanner tickets in memory. Free deployments can sleep and will require another sign-in after a restart.

## Database setup

For a new project run Neon CLI initialization with the desired project, production branch and Postgres service, then run `neon deploy`. Keep the resulting root .env.local or .env private. Install backend/requirements.txt in a Python 3.12 virtual environment and run `python backend/postgres.py` once. The script uses DATABASE_URL_UNPOOLED for the idempotent schema in backend/schema.sql. This step was completed for the connected project. The app uses DATABASE_URL with Psycopg and Neon pooling. Never add either URL to frontend variables.

Member password hashes, saved IDs, published admin settings and the refreshed directory with its report live in the skillbound schema. Local guest mode continues using local files. Existing local accounts do not migrate automatically. To transfer homepage, prompt and collection settings, export a preset locally and review it before publishing on the hosted site.

## Render Blueprint

1. Run `python scripts/owner_hash.py` with the backend virtual environment. Choose a new password and privately copy the bcrypt output. Sign in with username **owner** and your original password.
2. In Render create a new Blueprint from this repository, branch main. Review render.yaml. Use the free Docker service with one instance. If the name is taken, use a unique name.
3. Enter DATABASE_URL from the Neon Connect dialog with connection pooling enabled, and OWNER_HASH from step 1. Paste the raw values without quotes. Do not use the unpooled URL. Leave STUDIO_INVITE unset and manage invitations in the hosted dashboard. Optionally set a public-read-only GITHUB_TOKEN in Render.
4. Confirm the free plan and deploy. The Dockerfile builds a static frontend and tests the scanner. Port 8123 and /health are configured. Render supplies RENDER_EXTERNAL_URL. For a custom domain set STUDIO_ORIGIN to its HTTPS origin without a trailing slash and use that domain for sign-in.
5. Check /health, sign in and visit /admin. Try Update skills now, save a shortlist and scan backend/samples/meeting-notes/SKILL.md. Verify persistence after a restart. From a trusted machine run `python scripts/check_release.py https://YOUR-SERVICE.onrender.com` to verify the hosted login, CSP, library and sample scan.

If creating a web service manually choose Docker, repository root, main, Free, PORT=8123, health path /health and the same two secrets. No external database service on Render is required.

## Development

Install npm dependencies at the repository root and in frontend. Run `npm run build` in the root to export frontend/.release. Run the backend suite with `python -m pytest -q` from backend in a local environment without hosted credentials. Keep a single worker. A free instance is intended for low traffic. Test RSS, cold starts and scanner latency before sharing access.

[Render Blueprint reference](https://render.com/docs/blueprint-spec) · [Free instance limits](https://render.com/docs/free) · [Neon connections](https://neon.com/docs/connect/connect-from-any-app)

## Invite a member

The Python app serves /login and /signup. Render hosts it and Neon stores the member records. The owner uses the password corresponding to OWNER_HASH. Keep that password and hash private.

Sign in as owner on the deployed site. Open /admin → Member invitations → Create invite link. Copy the link before leaving the page and send it privately. It fills in the signup code automatically. Anyone who has that link can register for seven days. Replace invite link invalidates the old link. Close registration stops new signups immediately. Existing members retain access.

Only the digest and expiry are stored in Neon. No email is sent. Before first use on an older installation, apply backend/schema.sql with python backend/postgres.py. A legacy STUDIO_INVITE works until you first issue or close a dashboard invitation. After that, the dashboard takes precedence.

Use Account → Sign out to end your session. The app also requires sign-in after one hour or a server restart. Save your shortlist and download work before signing out.
