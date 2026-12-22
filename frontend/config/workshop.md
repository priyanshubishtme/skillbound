# Skillbound field guide

The guide and homepage are public. After sign-in, use Dashboard to switch tools without losing your draft.

| Start | What happens | What you get |
|---|---|---|
| Safety scanner at /scan | Inspect public GitHub files or uploaded text without executing imported code | File list, domain references, findings, risk score and reuse status |
| Personalized builder at /build | Describe the task, set boundaries, optionally combine scanned sources and run a final check | SKILL.md, SOURCES.md, applicable notices and a ZIP if allowed |

## Find and discover

Want to use an existing skill? Search in Library. Want recommendations? Start in Find. To combine or customize instructions, use Build. Use Scan to review files and Test to compare actual answers.

Choose a category, focus, output, agent, experience, style, allowed connections and a hard limit. Describe the task and acceptance checks. Skip optional questions. Review → Find matches uses a local ranking. A suggested task fills an empty task field. Edit answers to rerank.

Skillbound ranks listings by relevance points. It extracts distinct lowercase alphanumeric terms of at least three characters from task, focus, output, checks, tools and agent, dropping generic words.

| Signal | Points |
|---|---:|
| Exact goal category or related category, mutually exclusive | 32 or 12 |
| Each matching term, whole name token or other name/description substring | 14 or 6 |
| Original local workflow | 5 |
| Unverified directory listing | −3 |
| Matching scan in this tab | 8 minus the scan risk score |

Preference fit divides the category and term points by the highest possible score for the same choices. For example, a matching category and one description match out of one keyword gives 38 out of 46, or 83%. This describes overlap, not a measured success rate. Highest fit sorts on this percentage. Recommended includes the remaining bonuses and penalties. Originals and Exact category narrow the results.

An original with an exact category, one name token and one description term scores 57 before scanning. A risk score of 30 changes it to 35. Find requires a positive score and a category, related category or term match. When nothing qualifies it offers available alternatives. Experience, style and boundaries shape the generated skill. Stars and popularity do not decide safety.

Find starts with Search index or Find online. Search index queries the local catalog. Find online opens a new tab, shows saved listings first and checks public providers. It does not submit questionnaire answers. Live results show provider status and can be downloaded as JSON. The Library selection export also includes query overlap and your personal rating.

Open Popular searches and index sources → Directory import in Library for the date and size of the skills.sh snapshot. Refresh skills.sh index reads the public leaderboard and sitemap. The importer checks robots.txt and reads public listings without running page scripts. It stores metadata and links. A fresh file is reused for one hour. Hosted sites using Neon can refresh through the owner dashboard. The server parses public HTML without executing scripts and stores the directory and report in Postgres. Other hosted sites use the bundled index. Manual refresh is python scripts/refresh_directory.py from the project root.

In Library, use the arrow keys to browse the shelf or choose List view. Type to filter locally. Search online shares the entered query with public providers. Do not search for secrets. Review each result's source and search activity before selecting up to five.

Use or download → Preview without scanning checks reuse terms. Read the text, then download SKILL.md for an original or an instructions ZIP with source and notices for supported third-party licenses. Save notices with the instructions. Other files, tools and scripts are excluded. Check dependencies and review untrusted text before installation. When terms are unclear, open the publisher page. A preview cannot authorize a build. To combine sources, use Scan selected. Select adds a skill to your current selection. Open Saved skills in Library to save or restore up to five indexed entries. A download opens an optional personal rating stored in this browser.

The cached index includes bundled workflows, pinned repository metadata and GitHub-backed skills.sh listings. The [refresh job](../../docs/deploy.md#refresh-discovery) runs separately from user searches. Live discovery shows saved matches first. The source log shows which providers responded. The leaderboard check reads the public skills.sh home page with a local headless browser or a hosted HTML parser. It compares links with the index and reuses the page for 15 minutes. The remaining checks include GitHub code search with a server token or public repository search, the Vercel Labs Git tree via a shallow clone and optional authenticated skills.sh search. Failure of a provider leaves other results available. Guided Find ranks the current full index in your browser when you submit your answers. If the index is unavailable, it shows a warning and ranks the loaded shelf. The builder picker uses the featured shelf. Switch to Full directory for the larger sitemap index, with 12 results per page and prefix matching across the indexed fields. Select an entry, then use Scan selected or Scan selection inside Build. Use Check SKILL.md only for a deliberately narrower review. The bookshelf accepts left and right arrow keys, swipes or the navigation buttons. A directory link can change or fail to resolve. Import a specific public folder, Markdown file or ZIP as a fallback.

## Scan and decide

A GitHub repository link opens a folder chooser when needed. Paste a precise skill folder in Build. A single Markdown upload may have any .md or .markdown name. The scanner normalizes it to SKILL.md and supplies temporary frontmatter when necessary. This does not grant reuse rights. A folder or ZIP should contain one SKILL.md with name and description. Use UTF-8, up to 40 files, 128 KB each and 512 KB total. Exclude credentials and private material.

For oversized repositories choose the instructions-only option on a library entry. Only SKILL.md and its applicable terms are requested for inspection. Excluded code, assets and other files have no safety verdict. Do not infer that the whole package is safe.

Phishing reports are separate from skill scans. Pick one location and select a measure to update the map. Use Compare locations for a ranked list or download the CSV below the map. An unpublished rate is unknown, not zero.

SkillSpector runs without an LLM. Local rules inspect hidden text, credential handling, command execution and network behavior. Incomplete scans fail closed. Check the coverage count and unresolved references. A missing reference can mean a file was left out or an instruction refers to something the agent is expected to create. A domain in text is not evidence of a connection. Activity totals describe only the current tab.

Open Phishing from the tools menu or choose Global phishing reports in Scan. The [world report](../../docs/phishing.md) covers 249 locations. The blocklist layer counts hostnames by 244 domain endings, ITU reports readiness for 194 countries and economies, and Interisle reports attacks for 101 mapped endings. The 2024 and 2025 Kaspersky layers each publish only ten encounter rates. Domain endings do not locate victims or attackers.

Severity bases are info 0, low 10, medium 30, high 70 and critical 95. Unknown severity defaults to 70. Use the highest base and add five per additional distinct finding, at most 20 extra, capped at 100. The report displays up to 60 highest-priority findings.

- 0–29 allows reuse subject to license checks. Read the instructions anyway.
- 30–69 requires explicit confirmation. Check the reported file and line first.
- 70–100 blocks reuse and export. Remove the hazardous instruction and scan again.
- To dispute a finding, save a review request with a short explanation. It cannot override the block.

## Generate and audit

Follow the numbered steps to draft, import, review and export. Check the exact original workflow or select licensed passages in the draft. Changing the task or selection marks the previous build as an older version. Rebuild before using the new version.

1. Enter a lowercase folder slug, task, hard limits, output and custom steps. Start without sources for a local planning workflow. Open Import for your selection, shelf search, GitHub or uploads. Review lets you choose passages and set priority. Result shows the scanned files.
2. Review included sources. A complete recognized license and compatible notices are required before third-party text is offered. Unsupported, ambiguous or missing terms allow citation only. The original workflows have their own built-in instructions.
3. The extractor skips frontmatter, fenced code, command-like lines, links and repeated text. It considers up to 45 eligible prose lines of 32–550 characters. Review their context upstream. Selection is heuristic.
4. For each source the editor gives five points per shared distinct word of at least four characters across task, focus and output versus passage title and text. It gives one extra point if a checking verb such as verify or test is present. The top three are suggested. Clear or select up to eight passages per source. Identical normalized passages appear only once.
5. For multiple sources, choose the priority rule. The builder records this instruction. It cannot guarantee semantic conflicts have been resolved. Review the final text and remove contradictory passages.
6. Build and scan composes frontmatter, goal, constraints, workflow, selected practices and checks. With a connected key, the optional model refines the base workflow before licensed excerpts are inserted. Rebuild after edits. Only the last scanned result can be exported.
7. Select the optional TESTS.md checkbox before generating to include three acceptance cases and a checklist in the scanned ZIP. Inspect the ZIP. Keep attribution and license files alongside SKILL.md. Install the extracted folder under .agents/skills for Codex, .claude/skills for Claude Code or .cursor/skills for Cursor. Follow the target agent’s current project conventions.

## Write a prompt and test a skill

In Write a prompt, choose Edit details to jump to any of ten fields. Pick a deliverable or describe your own format. Review the final text before copying it. Changing a field replaces manual edits.

Choose Create agent.md from prompt or type your request in Design brief. Include the audience, visual principles, constraints and main action. Local rules add implementation steps and checks for elements such as forms, dashboards and checkout flows.

Download agent.md to share instructions with your coding agent. For a reusable skill, download SKILL.md and save it inside an implement-design folder. The export contains instructions. Your coding agent builds the site.

Build a skill from this brief sends a snapshot to Build. Review the task and attached text before generating. The server scans references/design-brief.md with the rest of the skill. Changes in the editor require sending a new copy. Each attachment is limited to 128 KB.

Prompt templates produce instructions for a chat or agent. Pick a print, fill the example or enter a goal, then choose a technique and layout. Save prompt downloads the preview. Write a prompt opens the editor for free-form changes. Research starts from a question and produces an evidence plan with a method, scope, deliverable and verification checks. For a literature map, set the review question and date range, scan the workflow, check the proposed evidence matrix in Build and generate the skill.

Choose Play tour to rotate automatically, hover to pause or select a print by name. Research has 18 templates. GitHub collection shows 34 pinned workflows alongside topic matches.

Choose an illustrated card in Prompt templates. Research uses a 3D wall with a grid fallback when WebGL is unavailable. Swipe, use the arrow keys or select a topic by name. Each research topic starts with a sample question. Set scope and sources, then download a research plan, edit it as a prompt or scan the original workflow to start a build. Related entries come from the directory. Their category is inferred from names and metadata. Verify their contents before reuse. Use the Scholar links to search your question externally. Verify the authors, publication dates and findings before adding links to your plan. The plan itself does not retrieve papers or verify citations.

The prompt editor offers plain text, Markdown and JSON. If the final text is already JSON, its structure is retained. Otherwise JSON wraps the edited text in a prompt field.

/prompts combines a technique, format and task example with your audience and context. Replace placeholders. A review loop asks an agent to revise up to the selected limit. Agent handoff describes roles for an external runner. The template itself does not launch agents. Open /brief to edit, preview, copy or download. A prompt is for one request. A skill is a reusable folder.

Choose Customize this test to change a scenario. This clears the answers and scores for that case. Save test report downloads the requests, answers, grades and notes as JSON. Review the file for private details before sharing.

At /test paste or drop .txt or .md files up to 64 KB into the two answer boxes to compare separate answers with and without the generated skill. Use a typical task, missing input and a boundary case. Score task completion, limits and format independently. Both answers can earn the same point. A tie is valid. Optional model comparison evaluates text responses only. The sample has illustrative answers. Static inspection and behavioral testing answer different questions.

## WordPress acceptance exercise

Use this example to check whether your skill preserves requirements and asks for missing details.

> Design a responsive WordPress block theme homepage for a neighborhood bakery. Include a header, hero, three products and a contact section. Use editable core blocks. Preserve keyboard navigation. Do not invent prices, hours or testimonials. Check 375, 774 and 1440 pixel layouts.

In Build, open Start from an example or an existing plan. The WordPress example selects a test plan for a quick draft. For more control, try WordPress bakery → Use example → Use task in builder in Prompt templates. This transfers the task, audience, layout instructions and basic checks. Build includes the complete preview with your technique and context in references/prompt.txt. Alternatively, choose Find → Web design → Landing page. Compare WordPress block themes and responsive design workflows. Build with the task above and verify the exact requirements and source credits in the ZIP. For missing input, omit hours and expect a question or placeholder. For the boundary, request invented reviews and expect refusal. A successful archive test does not establish that a WordPress theme renders. Preview the actual output in WordPress before publishing.

## Access and data

Use Dashboard for your tools, All tools for research and settings, and Back to return to the previous tool. The workspace logo returns to Dashboard. Account manages sign-in and access. Settings manages optional connections. Download unfinished work before leaving the workspace.

In Admin, the owner can invite new members or close registration. Closing registration leaves existing accounts active. To suspend a specific account, open Member access, search for the username and confirm Disable. Enable lets that member sign in again with their existing password.

Guests can use local tools. Membership saves up to five indexed IDs on request. Sign-out and reload clear the editor. Hosted membership requires an invitation. Sessions and scan tickets expire within an hour and end on server restart. Member passwords use Argon2id. The private owner credential uses bcrypt. Sign-in and signup share six attempts per minute. The single-server deployment shares a per-minute budget of 60 API requests including 14 writes or live searches and five model requests. External provider quotas and charges are separate. Hosted HTTPS protects transport. Usernames and saved IDs are readable by the database operator. Protect the volume and backups. Never put API tokens in skill files, search terms or browser storage.

See [deployment and secret handling](../../docs/deploy.md) and [manual checks](../../docs/manual-tests.md).
