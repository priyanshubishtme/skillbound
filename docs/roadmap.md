# Work after Phase 1

Each tool lives in a single feature component. The home section and its dedicated route
mount the same component with the same state model. Keep secrets out of that model.
The local brief is a starter for the questionnaire. No scanner or discovery endpoint is public.

## Phase 2

Index about 30 real skills with revision, license, source and maintenance metadata.
Start with a searchable list, then add a virtualized shelf. Unknown risk stays unscanned.

## Proposal for review before Phase 3

Use a 0–100 risk index, higher means more risk. This is a policy score, never a probability.
Deduplicate by rule, file and evidence. Base the score on the strongest finding
(0 none, 10 low, 30 medium, 70 high, 95 critical). Add 5 for each additional distinct
finding, capped at 20 extra points and 100 overall. Document each rule's severity.
Validate thresholds on benign and concerning examples before approving them.

- 0–29 low. Show warnings and allow selection.
- 30–69 medium. Require explicit, recorded confirmation for this exact revision.
- 70–100 high. Block building and export.
- Failed, partial, unsupported or missing scans have no score and cannot proceed.

Every finding includes file, line, evidence, rule and scanner version.
Provide a “Request review” action with a reason and minimal redacted evidence.
A reviewer reproduces the finding and records a decision and rationale.
Only a reviewer can dismiss a finding. Scope the exception to the content hash,
rule, location and scanner version. Retain the original result and audit trail.
Expire exceptions on changes, rescan and show both original and adjusted verdicts.
Pending review never bypasses a block. Rescan the assembled download.

## Phases 4–8

- Drive questions and matching from data. Keep the no-key workflow available.
- Public GitHub search reads GITHUB_TOKEN from backend/.env only. Use a minimally
  scoped token, never in browser bundles, client responses, logs or URLs.
- For skills.sh try the cached index, shallow git clone of approved public repos,
  the website only when terms and robots permit, optional server-side Vercel-token
  API if supported, then manual link or upload. Show provenance and failures.
- Bound fetches, redirects, extraction and scan jobs. Isolate untrusted files and
  never execute them. Deduplicate by hash. Respect upstream quotas and Retry-After.
- Before public deployment use shared rate limiting, per-operation quotas,
  trusted proxy configuration, TLS and edge request limits. The local in-memory
  limit covers one worker only. Replace inline script allowance with CSP nonces.
- Build licensed, attributed downloads. Compare outputs, add prompt templates,
  test accessibility, mobile performance and production security.
