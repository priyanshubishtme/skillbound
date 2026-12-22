import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";

test("Search the index from Find and keep a personal rating",async({page})=>{
  await page.goto("/find");
  await page.getByLabel("Skill keywords").fill("literature-map");
  await page.getByText("Search index",{exact:true}).click();
  await expect(page).toHaveURL(/library$/);
  await expect(page.locator("article:visible h3")).toHaveText("literature-map");
  async function downloadSkill(){
    await page.locator(".skill-detail").getByText(/Use or download · literature-map/).click();
    await page.locator(".skill-detail").getByText("Preview without scanning").click();
    await page.locator(".skill-detail").getByText("Download SKILL.md ↓").click();
  }
  await downloadSkill();
  await page.getByLabel("Rate 4 of 5").click();
  await page.getByRole("dialog").getByText("Done",{exact:true}).click();
  await page.getByRole("button",{name:"Select skill",exact:true}).click();
  const pending=page.waitForEvent("download");
  await page.getByText("Save selection JSON ↓").click();
  const saved=JSON.parse(await readFile(await (await pending).path(),"utf8"));
  expect(saved.items[0]).toMatchObject({name:"literature-map",personalRating:4,keywordCoverage:100});
  await page.reload();
  await page.getByLabel("Search skills").fill("literature-map");
  await downloadSkill();
  await expect(page.getByLabel("Rate 4 of 5")).toHaveAttribute("aria-pressed","true");
  await page.keyboard.press("Escape");
  await page.getByText("Popular searches and index sources").click();
  await page.getByText(/skills.sh · Directory import/).click();
  await expect(page.getByText(/leaderboard links · Snapshot/)).toBeVisible();
});

test("Find online streams a public search to the result list",async({page})=>{
  await page.goto("/find");
  await page.getByLabel("Skill keywords").fill("wordpress");
  const stream=page.context().waitForEvent("page");
  await page.getByText("Find online ↗").click();
  const tab=await stream;
  await expect(tab.locator(".search-cards section").first()).toBeVisible({timeout:15000});
  await expect(tab.locator(".search-cards")).toContainText("wordpress",{ignoreCase:true});
  await expect(tab.getByText("Save results JSON ↓")).toBeEnabled();
});

test("Select a research template and open GitHub sources",async({page})=>{
  await page.goto("/research");
  await page.locator(".rotunda:visible").getByLabel("Select a print").selectOption({label:"Accessibility audit"});
  await expect(page.getByLabel("Your question")).toHaveValue(/keyboard/);
  await page.getByRole("button",{name:"GitHub collection"}).click();
  await expect(page.locator(".connections-scroll .related")).toHaveCount(34);
  await page.locator(".rotunda:visible").getByText("Play tour ▷").click();
  await page.mouse.move(0,0);
  await expect(page.locator(".rotunda:visible h2")).toHaveText("Win and loss analysis",{timeout:8000});
  await page.getByText("Pause tour").click();
});

test("Export a customized comparison with the actual answers and grades",async({page})=>{
  await page.goto("/test");
  await page.getByText("Try a meeting notes test →").click();
  await page.getByText("Customize this test").click({timeout:30000});
  await page.getByLabel("Scenario request").fill("Who owns the next action?");
  await page.getByLabel("Without skill",{exact:true}).fill("Unknown");
  await page.getByLabel("With skill",{exact:true}).fill("Noor");
  for(const input of await page.locator("select:visible").all())await input.selectOption("b");
  await page.getByLabel("Evidence for your rating").fill("Names the owner.");
  const pending=page.waitForEvent("download");
  await page.getByText("Save test report ↓").click();
  const report=JSON.parse(await readFile(await (await pending).path(),"utf8"));
  expect(report.cases[0]).toMatchObject({withSkill:"Noor",outcome:"Skill wins",notes:"Names the owner."});
});
