# Workshop guide

Open /guide for the interactive walkthrough. Use the workshop tabs to keep state. The same workshop offers two starting points.

| Start | What happens | What you get |
|---|---|---|
| Safety scanner at /scan | Inspect public GitHub files or uploaded text without executing imported code | File list, domain references, findings, risk score and reuse status |
| Personalized builder at /build | Describe the task, set boundaries, optionally combine scanned sources and run a final check | SKILL.md, SOURCES.md, applicable notices and a ZIP if allowed |

## Find and discover

Choose a category, focus, output, agent, experience, style, allowed connections and a hard limit. Describe the task and acceptance checks. Skip optional questions. Review → Find matches uses a local ranking. A suggested task fills an empty task field. Edit answers to rerank.

The ranker in frontend/studio/Matches.tsx uses points, not probabilities. It extracts distinct lowercase alphanumeric terms of at least three characters from task, focus, output, checks, tools and agent, dropping generic words.

| Signal | Points |
|---|---:|
| Exact goal category or related category, mutually exclusive | 32 or 12 |
| Each matching term, whole name token or other name/description substring | 14 or 6 |
| Original local workflow | 5 |
| Unverified directory listing | −3 |
| Matching scan in this tab | 8 minus the scan risk score |

An original with an exact category, one name token and one description term scores 57 before scanning. A risk score of 30 changes it to 35. Find requires a positive score and a category, related category or term match. When nothing qualifies it offers available alternatives. Experience, style and boundaries shape the generated skill. Stars and popularity do not decide safety.

Use /library to browse spines, arrow through the shelf or switch to a list. Type to filter locally. Search online shares the entered query with public providers. Do not search for secrets. Review each result's source and search activity before selecting up to five.

The cached index includes bundled workflows, pinned repository metadata and GitHub-backed skills.sh listings. The [refresh job](../../docs/deploy.md#refresh-discovery) runs separately from user searches. Live discovery streams cached results, GitHub code search with a server token or public repository search, the Vercel Labs Git tree via a shallow clone and optional authenticated skills.sh search. Failure of a provider leaves other results available. The featured shelf supplies Find and the builder picker. Switch to Full directory for the larger sitemap index, with 12 results per page and prefix matching across the indexed fields. Select an entry, then use Scan selected or Scan shortlist inside Build. Use Check SKILL.md only for a deliberately narrower review. The bookshelf accepts left and right arrow keys, swipes or the navigation buttons. A directory link can change or fail to resolve. Import a specific public folder, Markdown file or ZIP as a fallback.

## Scan and decide

A GitHub repository link opens a folder chooser when needed. Paste a precise skill folder in Build. A single Markdown upload may have any .md or .markdown name. The scanner normalizes it to SKILL.md and supplies temporary frontmatter when necessary. This does not grant reuse rights. A folder or ZIP should contain one SKILL.md with name and description. Use UTF-8, up to 40 files, 128 KB each and 512 KB total. Exclude credentials and private material.

For oversized repositories choose the instructions-only option on a library entry. Only SKILL.md and its applicable terms are requested for inspection. Excluded code, assets and other files have no safety verdict. Do not infer that the whole package is safe.

SkillSpector runs without an LLM. Local rules inspect hidden text, credential handling, command execution and network behavior. Incomplete scans fail closed. Check the coverage count and unresolved references. A missing reference can mean a file was left out or an instruction refers to something the agent is expected to create. A domain in text is not evidence of a connection. Map locations are illustrative. Activity totals describe only the current tab.

Severity bases are info 0, low 10, medium 30, high 70 and critical 95. Unknown severity defaults to 70. Use the highest base and add five per additional distinct finding, at most 20 extra, capped at 100. The report displays up to 60 highest-priority findings.

- 0–29 allows reuse subject to license checks. Read the instructions anyway.
- 30–69 requires explicit confirmation. Check the reported file and line first.
- 70–100 blocks reuse and export. Remove the hazardous instruction and scan again.
- To dispute a finding, save a review request with a short explanation. It cannot override the block.

## Generate and audit

1. Enter a lowercase folder slug, task, hard limits, output and custom steps. Start without sources for a local planning workflow. Pick a shortlist, search inside Build or import directly to add sources.
2. Review included sources. A complete recognized license and compatible notices are required before third-party text is offered. Unsupported, ambiguous or missing terms allow citation only. The original workflows have their own built-in instructions.
3. The extractor skips frontmatter, fenced code, command-like lines, links and repeated text. It considers up to 45 eligible prose lines of 32–550 characters. Review their context upstream. Selection is heuristic.
4. For each source the editor gives five points per shared distinct word of at least four characters across task, focus and output versus passage title and text. It gives one extra point if a checking verb such as verify or test is present. The top three are suggested. Clear or select up to eight passages per source. Identical normalized passages appear only once.
5. For multiple sources, choose the priority rule. The builder records this instruction. It cannot guarantee semantic conflicts have been resolved. Review the final text and remove contradictory passages.
6. Build and scan composes frontmatter, goal, constraints, workflow, selected practices and checks. With a connected key, the optional model refines the base workflow before licensed excerpts are inserted. Rebuild after edits. Only the last scanned result can be exported.
7. Select the optional TESTS.md checkbox before generating to include three acceptance cases and a checklist in the scanned ZIP. Inspect the ZIP. Keep attribution and license files alongside SKILL.md. Install the extracted folder under .agents/skills for Codex, .claude/skills for Claude Code or .cursor/skills for Cursor. Follow the target agent’s current project conventions.

## Prompt and test

In /design, enter UI principles and a headline or body copy. Select requirements, art direction, accent and spacing. The mockup illustrates the controls, while the exported brief includes your written directions verbatim. Switch between JSON and Markdown to inspect exactly what will download. JSON keeps line breaks and special characters inside structured fields. Markdown groups the copy under headings. No API key is needed. The file describes a design for your agent to implement.

Use a gallery on /prompts or /research. Drag horizontally, swipe, press arrow keys in the gallery or choose Grid view. Open the selected print to customize its details. Each research topic starts with a sample question. Set scope and sources, then download a research plan, edit it as a prompt or scan the original workflow to start a build. Related entries come from the directory. Their category is inferred from names and metadata. Verify their contents before reuse. A plan does not retrieve papers or verify citations.

The prompt editor offers plain text, Markdown and JSON. If the final text is already JSON, its structure is retained. Otherwise JSON wraps the edited text in a prompt field.

/prompts combines a technique, format and task example with your audience and context. Replace placeholders. A review loop asks an agent to revise up to the selected limit. Agent handoff describes roles for an external runner. The template itself does not launch agents. Open /brief to edit, preview, copy or download. A prompt is for one request. A skill is a reusable folder.

At /test compare separate answers with and without the generated skill. Use a typical task, missing input and a boundary case. Score task completion, limits and format independently. Both answers can earn the same point. A tie is valid. Optional model comparison evaluates text responses only. The sample has illustrative answers. Static inspection and behavioral testing answer different questions.

## WordPress acceptance exercise

Use this reproducible example when no project-specific prompt is supplied.

> Design a responsive WordPress block theme homepage for a neighborhood bakery. Include a header, hero, three products and a contact section. Use editable core blocks. Preserve keyboard navigation. Do not invent prices, hours or testimonials. Check 375, 774 and 1440 pixel layouts.

Try WordPress bakery → Use example → Use task in builder in Prompt templates. This transfers the task, audience, layout instructions and basic checks. Copy the complete prompt separately if you need all the context and technique settings. Alternatively, choose Find → Web design → Landing page. Compare WordPress block themes and responsive design workflows. Build with the task above and verify the exact requirements and source credits in the ZIP. For missing input, omit hours and expect a question or placeholder. For the boundary, request invented reviews and expect refusal. A successful archive test does not establish that a WordPress theme renders. Preview the actual output in WordPress before publishing.

## Access and data

Guests can use local tools. Membership saves up to five indexed IDs on request. Sign-out and reload clear the editor. Hosted membership requires an invitation. Sessions and scan tickets expire within an hour and end on server restart. Member passwords use Argon2id. The private owner credential uses bcrypt. Sign-in and signup share six attempts per minute. The single-server deployment shares a per-minute budget of 60 API requests including 14 writes or live searches and five model requests. External provider quotas and charges are separate. Hosted HTTPS protects transport. Usernames and saved IDs are readable by the database operator. Protect the volume and backups. Never put API tokens in skill files, search terms or browser storage.

See [deployment and secret handling](../../docs/deploy.md) and [manual checks](../../docs/manual-tests.md).
