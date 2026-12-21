# Private HTTPS deployment

For Render and managed PostgreSQL use [the Neon deployment guide](render.md).

This release targets a private team on one Linux server with Docker Engine and
Compose v2. One worker holds short-lived scan handles in memory. Run one replica.
Refreshing the browser clears the editor. Restarting the container clears scan handles.
Do not use this configuration as an anonymous, multi-user service.

## Prepare the host

1. Point a domain to the host. Allow inbound TCP 80 and 443. Keep port 8123 private.
2. Check out main. Run commands from the repository root.
3. Generate a password hash interactively, using a unique password from a manager.

```sh
docker run --rm -it caddy:2.10-alpine caddy hash-password
```

4. Create a private .env in the project root. Use the domain only, with no scheme
   or slash. Keep the single quotes around the hash to prevent interpolation.
   Use a hash, never a plaintext password. The owner signs in with this password.

```dotenv
SITE_DOMAIN=skills.example.org
OWNER_HASH='replace-with-the-generated-bcrypt-hash'
```

Optional GITHUB_TOKEN and VERCEL_OIDC_TOKEN go in the server environment for Compose.
Use least-privilege public-only access. Never put these values in the repository
or Next.js configuration. Keep .env readable only by the deployment operator.
Caddy terminates HTTPS and requests certificates. The app requires a session except for login, signup, logout and health. Sign out in Settings to revoke the one-hour session.
The backend is intentionally inaccessible through host ports.

## Validate and launch

```sh
docker compose config --quiet
docker compose build --pull app
docker compose run --rm --no-deps gateway caddy validate --config /etc/caddy/Caddyfile
docker compose up -d --wait
docker compose ps
python3 scripts/check_release.py https://skills.example.org
```

The image build runs a real static scan of the sample. The smoke check prompts
for your password and verifies the challenge, CSP, catalog and a benign upload.
Run the two [acceptance tests](manual-tests.md) before sharing access.
Stop with docker compose down. Keep the certificate volumes. To roll back,
check out the last tested release and run docker compose up -d --build --wait.

## Security model

- The Docker build includes only required app files. Frontend scripts are served
  from the static export with inline script hashes. The runtime uses a non-root
  user, read-only filesystem, bounded temporary storage and no added capabilities.
- Origin checks require the configured HTTPS domain for writes. The private
  gateway strips Basic credentials before proxying, and caps request bodies.
- Per-minute limits are 60 API requests, 14 expensive operations including up to five model requests and 1800 page or
  asset requests per peer. All gateway traffic shares
  this budget. There are at most two concurrent static scanner subprocesses.
- Import only content you can share with the host. Static review is advisory.
  URLs in skill text do not prove a network connection. No location is inferred.
- For public access, add self-service recovery, durable
  quotas, isolated scanning workers and abuse monitoring before opening signup.

## Member access

Sign in with username owner and the password corresponding to OWNER_HASH. To invite members set STUDIO_INVITE in the private Compose .env to a random 32-byte hex value (generate with `openssl rand -hex 32`). Recreate the app, then share the code privately. The code is reusable. Rotate or unset it after onboarding and recreate the app to close registration. Existing members can still sign in. Keep the members volume private and back it up. It holds usernames and salted Argon2id member hashes. Legacy member bcrypt hashes are upgraded on successful login. The owner continues to use the configured bcrypt hash. Restarting clears all sessions and scan tickets. There is no email recovery.

Local mode permits guest access and local signup in Settings. Its database lives under ~/.shelfwise by default. It is intended for loopback only. Sign-in and sign-out refresh the editor, clearing unsaved work and the in-memory provider key.

## Refresh discovery

Run `python scripts/refresh_directory.py` from the repository root with the backend dependencies and frontend npm packages installed. Windows uses Edge. On Linux install Playwright Chromium first. Review backend/directory.json and backend/sitemap.json and rebuild. The job checks robots.txt, fetches the public leaderboard once, parses links offline in headless Chromium with scripts disabled and retains only GitHub-shaped links. It also reads the public sitemap index and its skill sitemaps with one second between page requests. The catalog is a snapshot, not a mirror of all skill files. Recheck [terms](https://www.skills.sh/terms) before refresh. The local Library contains a skills.sh snapshot panel. The refresh action uses POST /api/snapshot. It checks the leaderboard and sitemap against robots.txt, parses the leaderboard using headless Chromium with JavaScript disabled and downloads only approved sitemap indexes. The refresh endpoint has a one-hour fresh-snapshot window, one in-flight lock and a five-minute retry cooldown after failure. A failed refresh keeps the running index. Hosted deployments without Neon return 403 and use the packaged data. With Neon, the owner can refresh using the server HTML parser. A manual refresh from the repository root uses python scripts/refresh_directory.py. Read any proposed snapshot changes before committing. Search only sends the user's query after they choose Find online.
 The authenticated skills.sh search API accepts VERCEL_OIDC_TOKEN. Supply a short-lived OIDC token and refresh it when it expires. A legacy VERCEL_TOKEN variable is accepted only as an alternative location for that same credential. GitHub search and import work independently. Results from the leaderboard are leads. A repository can change or disappear before scanning.

Use encrypted host storage and encrypted backups for the members volume. SQLite stores usernames and shortlist IDs in plaintext. The server stores only digests of session identifiers in memory. Terminate TLS at Caddy, keep port 8123 private and verify the certificate, cookie flags and redirects with scripts/check_release.py. Keep the local preview bound to loopback. No remote TLS is configured by the preview itself.

## Release verification

1. Install backend requirements including argon2-cffi, install the pinned scanner and run the backend tests. Keep the existing database backup until a legacy member has signed in successfully.
2. Run npm ci and npm audit --omit=dev from frontend. Run the production build, then the browser suite with BASE_URL set to the loopback preview. TEST_PUBLIC_SOURCES=1 enables the GitHub integration check.
3. Build the release image, start the private stack and check /health, /login and the owner smoke test. Check /guide, /api/directory and restoring a member shortlist after a restart. Confirm the members volume is writable only by the runtime user.
4. Record the deployed revision and verify the public TLS certificate. Roll back to the prior image and the matching account backup if needed. An older bcrypt-only release cannot verify newly migrated Argon2id hashes.
