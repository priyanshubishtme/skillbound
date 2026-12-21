# Two acceptance tests

## 1. Combine two external sources

Open /library and expand “Try a two-skill workflow”. Select the pair, then scan
both sources. In Build, inspect the selected passages and deselect one. Add an
instruction about which workflow takes priority. Build and scan, then download.
Verify the two source sections, upstream revisions and both Apache licenses.
This test needs network access and uses a fresh tab. Upstream availability and
scan verdicts may change. A high-risk result must still block building.

### Offline alternative

Open /find on the local site. Choose Writing and Meeting notes.
Enter "Turn meeting notes into decisions and actions with owners and due dates."
Choose Codex, Beginner, Concise, None and Share private data under the actions
the skill must never take. Review the answers, then find matches.

Select meeting-notes and scan it. Read the verdict and build with the approved
source. Use the default folder name. Wait for the second scan and download the ZIP.

Expected result: the ZIP contains my-agent-skill/SKILL.md and
my-agent-skill/SOURCES.md. The skill names the correct task, states what it
must never do and tells the agent to distinguish decisions from proposals.
The sources file credits the original workflow. No API key is needed.

## 2. Check the high-risk block

Open /scan in a fresh tab. Upload backend/samples/blocked-example/SKILL.md.
This is an inert text fixture, not an installable skill. Do not run it in an agent.
The quoted override phrase is deliberately included to exercise the local rule.

Expected result: high risk, a finding with a line number and no approved source.
Saving a review request must not enable a build. The Build page must not allow
a download from that scan.

## Checks at 774 × 782

- Choose Web design and Responsive code, skip to Review and find matches. Verify the top result includes responsive-site. Edit answers to change the ranking.
- Open Build directly. Write a task and custom steps, build, then inspect the ZIP. Add a source from the picker to try blending.
- Upload a renamed Markdown file without frontmatter. Check the temporary header notice and file count. Inspect the report without executing the file.
- Try the meeting notes example on Test. Switch tasks and verify separate grades. The map belongs only on Scan.
- Pick Review loop and JSON. Open the prompt editor and confirm that the preview parses as JSON.
- Sign up locally. Choose two catalog entries, save them in Settings and sign out. Log back in, restore the saved list and confirm the selection in Library.

## WordPress Playground

The [bakery blueprint](wordpress.blueprint.json) is a hand-authored response to the [workshop prompt](../frontend/config/workshop.md#wordpress-acceptance-exercise). It installs a disposable block theme. It is separate from the generated agent skill ZIP. Run in an isolated environment, with no existing site or database mounted.

```sh
npx --yes @wp-playground/cli@3.1.72 server --port=9418 --blueprint=docs/wordpress.blueprint.json
```

Wait for Playground to finish installing, then open http://127.0.0.1:9418/. Stop it after testing. Use Tab to focus Bakes, then Visit. Check the three product cards stack at 375 and 774 pixels and form three columns at 1440 pixels. Confirm placeholders remain for business details and scroll width equals viewport width. See the [mobile](wordpress-mobile.png) and [desktop](wordpress-desktop.png) reference renders.

For a separate skill generation check, run frontend/tests/guide.spec.ts. It sends the WordPress task from the prompt library to Build, opts into TESTS.md and checks the scanned result. For large external skill folders use instructions-only inspection deliberately. Never treat that as verification of omitted files.
