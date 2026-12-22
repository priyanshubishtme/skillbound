import {expect,test} from "@playwright/test";
import {readFile} from "node:fs/promises";

test("Restore a multi-page brief and scan it in the finished skill",async({page})=>{
  test.setTimeout(90000);
  await page.goto("/design");
  await page.getByText("Try an example").click();
  const download=page.waitForEvent("download");
  await page.getByText("Download .json").click();
  const bytes=await readFile(await (await download).path());
  await page.reload();
  await page.getByText("Add pages, copy and visual styles").click();
  await page.getByText("Continue from a saved brief").click();
  await page.getByLabel("Restore design brief").setInputFiles({name:"brief.json",mimeType:"application/json",buffer:bytes});
  await expect(page.getByText(/Restored 2 page/)).toBeVisible();
  await page.getByRole("button",{name:"Visit the studio",exact:true}).click();
  await expect(page.locator(".mock strong")).toHaveText("See the press at work");
  await page.getByText("Build a skill from this brief").click();
  await expect(page.locator(".attached-document pre")).toContainText("River Street Print Room");
  await page.getByRole("button",{name:"Build and scan",exact:true}).click();
  await expect(page.locator("#output pre")).toContainText("references/design-brief.md",{timeout:60000});
  await expect(page.getByText("Download ZIP ↓")).toBeEnabled();
});

test("Filter templates and carry the customized prompt into Build",async({page})=>{
  await page.goto("/prompts");
  await page.getByLabel("Search templates").fill("interview");
  await page.locator(".templates").getByText("Interview digest").click();
  await page.getByText("Use example",{exact:true}).click();
  await page.getByLabel("Desired deliverable").fill("Five interview themes");
  await page.getByLabel("Constraints",{exact:true}).fill("Redact names");
  await page.getByText("Use task in builder").click();
  await expect(page.locator(".attached-document pre")).toContainText("Five interview themes");
  await expect(page.locator(".attached-document pre")).toContainText("Redact names");
});

test("Turn a prompt into downloadable agent instructions",async({page})=>{
  await page.goto("/brief");
  await page.locator("#task").fill("Design a shop page with a contact form");
  await page.getByText("Create agent.md from prompt").click();
  await expect(page).toHaveURL(/design$/);
  const preview=page.locator(".agent-file pre");
  await expect(preview).toContainText("Design a shop page");
  await expect(preview).toContainText("Label each field");
  await expect(preview).toContainText("checkout confirmation");
  const pending=page.waitForEvent("download");
  await page.getByText("Download agent.md").click();
  const file=await pending;
  expect(file.suggestedFilename()).toBe("agent.md");
  expect(await readFile(await file.path(),"utf8")).toBe(await preview.textContent());
});
test("Menu opens below the trigger and account has its own page",async({page})=>{
  await page.setViewportSize({width:1700,height:900});
  await page.goto("/dashboard");
  await expect(page.locator(".desk-cards img")).toHaveCount(4);
  await page.locator(".tool-menu").click();
  const anchor=(await page.locator(".tool-menu").boundingBox())!;
  const menu=(await page.locator("#tool-links").boundingBox())!;
  expect(Math.abs(menu.x+menu.width-anchor.x-anchor.width)).toBeLessThan(2);
  expect(menu.y).toBeGreaterThanOrEqual(anchor.y+anchor.height);
  await page.locator(".account-nav").click();
  await expect(page).toHaveURL(/account$/);
  await expect(page.locator(".scene")).toHaveCount(0);
  await page.locator(".tool-bar .logo").click();
  await expect(page).toHaveURL(/dashboard$/);
});
