import {test,expect,Page} from "@playwright/test";
import {readFile} from "node:fs/promises";

async function download(page:Page,ext:string,name:string){
  const pending=page.waitForEvent("download");
  await page.locator(".document:visible").getByRole("button",{name:"Download ."+ext}).click();
  const file=await pending;
  expect(file.suggestedFilename()).toBe(name+"."+ext);
  return readFile(await file.path(),"utf8")
}

for(const width of [320,774,1440]){
  test("Export design as an installable instruction file at "+width,async({page})=>{
    await page.setViewportSize({width,height:800});
    await page.goto("/design");
    await expect(page.getByText("Download agent.md")).toBeDisabled();
    await page.getByLabel("Design request").fill("Build a dashboard for Café inventory");
    await page.getByRole("button",{name:"SKILL.md",exact:true}).click();
    const pending=page.waitForEvent("download");
    await page.getByText("Download SKILL.md").click();
    const file=await pending;
    expect(file.suggestedFilename()).toBe("SKILL.md");
    const content=await readFile(await file.path(),"utf8");
    expect(content).toBe(await page.locator(".agent-file pre").textContent());
    expect(content).toContain("name: implement-design");
    expect(content).toContain("Café inventory");
    expect(content).toContain("charts");
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

test("Research gallery navigation and related listings",async({page})=>{
  await page.setViewportSize({width:375,height:850});
  await page.goto("/research");
  const gallery=page.locator(".rotunda:visible");
  await gallery.locator(".room").press("ArrowRight");
  await expect(gallery.locator("h2")).toHaveText("User interviews");
  await gallery.getByLabel("Select a print").selectOption({label:"Market research"});
  await page.getByLabel("Your question").fill("Where are customers underserved?");
  const json=await download(page,"json","market-landscape");
  expect(JSON.parse(json).question).toBe("Where are customers underserved?");
  await page.getByText("Explore related skills →").click();
  await expect(page.getByLabel("Filter category")).toHaveValue("Research");
  await expect(page.getByLabel("Search skills")).toHaveValue("market research");
  await expect(page.locator("article:visible h3")).toBeVisible();
});

test("Choose an illustrated prompt and export it",async({page})=>{
  await page.goto("/prompts");
  await expect(page.locator(".room")).toHaveCount(0);
  await page.getByRole("button",{name:/Scroll story/}).click();
  await page.getByText("Use example",{exact:true}).click();
  await page.getByRole("button",{name:"JSON",exact:true}).click();
  const pending=page.waitForEvent("download");
  await page.getByText("Save prompt ↓").click();
  const file=await pending;
  expect(file.suggestedFilename()).toBe("design-prompt.json");
  expect(JSON.parse(await readFile(await file.path(),"utf8")).Goal).toContain("coffee bean");
});

test("Carry the research question and approved workflow into a scanned skill",async({page})=>{
  test.setTimeout(85000);
  await page.goto("/research");
  const question="How do new hires find technical documentation?";
  await page.getByLabel("Your question").fill(question);
  await page.getByLabel("Sources and scope").fill("Only studies since 2020");
  await page.getByText("Scan and use in builder →").click();
  await expect(page.getByPlaceholder("Describe what the skill should accomplish.")).toHaveValue(question,{timeout:30000});
  await page.getByText("3 · Review").click();
  await expect(page.locator(".extract:visible")).toHaveCount(1);
  await page.getByText("Build and scan",{exact:true}).click();
  await expect(page.getByText("Download ZIP ↓")).toBeEnabled({timeout:35000});
  const preview=page.locator("pre:visible").filter({hasText:"Group studies by research question"});
  await expect(preview).toContainText(question);
  await expect(preview).toContainText("Only studies since 2020");
});
