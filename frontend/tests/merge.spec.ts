import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";

test("Reuse two pinned licensed sources with original evidence",async({page})=>{
  test.skip(process.env.TEST_PUBLIC_SOURCES!=="1","Explicit live GitHub integration test");
  test.setTimeout(150000);
  await page.goto("/scan");
  const link=page.getByLabel("Public GitHub folder");
  await link.fill("https://github.com/openai/skills/tree/49f948faa9258a0c61caceaf225e179651397431/skills/.curated/define-goal");
  await page.getByText("Scan link",{exact:true}).click();
  await expect(page.getByText("Build with 1 →")).toBeEnabled({timeout:45000});
  await link.fill("https://github.com/anthropics/skills/tree/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/internal-comms");
  await page.getByText("Scan link",{exact:true}).click();
  const build=page.getByText("Build with 2 →");
  await expect(build).toBeEnabled({timeout:45000});
  await build.click();

  await page.getByPlaceholder("Describe what the skill should accomplish.").fill("Share a weekly status update and define the next goal.");
  await page.getByText("3 · Review").click();
  await expect(page.locator(".extract")).toHaveCount(2);
  await page.getByPlaceholder("Prioritize the first workflow",{exact:false}).fill("Prioritize the project goal.");
  await page.getByText("Build and scan",{exact:true}).click();
  const zip=page.getByText("Download ZIP ↓");
  await expect(zip).toBeEnabled({timeout:40000});
  const downloading=page.waitForEvent("download");
  await zip.click();
  const path=await (await downloading).path();
  execFileSync("python",["-c",[
    "import sys,zipfile",
    "z=zipfile.ZipFile(sys.argv[1])",
    "body=z.read('my-agent-skill/SKILL.md')",
    "assert b'[source 1]' in body and b'[source 2]' in body",
    "assert z.read('my-agent-skill/SOURCES.md').count(b'Adapted from')==2",
    "assert len([k for k in z.namelist() if k.endswith('LICENSE.txt')])==2",
  ].join(";"),path]);
});
