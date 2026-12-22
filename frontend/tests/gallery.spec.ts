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
  test("Design exports preserve copy and visual settings at "+width,async({page})=>{
    await page.setViewportSize({width,height:850});
    await page.goto("/design");
    const doc=page.locator(".document:visible");
    await expect(doc.getByText(/Download/).first()).toBeDisabled();
    const requests:string[]=[];
    page.on("request",r=>requests.push(r.url()+r.postData()));
    const copy='A "quiet" café\nदो कप · 東京 & tea';
    await page.getByLabel("UI design principles",{exact:true}).fill("Use high contrast and generous spacing.");
    await page.getByLabel("Body text",{exact:true}).fill(copy);
    await page.getByLabel("Headline",{exact:true}).fill("Two cups");
    await page.getByLabel("Call to action",{exact:true}).fill("Visit");
    await page.getByRole("button",{name:"Garden",exact:true}).click();
    await page.getByRole("button",{name:"Phone",exact:true}).click();
    await expect(page.locator(".brief-stage")).toHaveAttribute("data-phone","true");
    await page.getByLabel("Who is it for?").fill("Readers");
    await page.locator(".brief-controls select").selectOption("Split hero");
    const json=await download(page,"json","design-brief");
    expect(JSON.parse(json)).toMatchObject({audience:"Readers",layout:"Split hero"});
    expect(JSON.parse(json)).toMatchObject({copy:{body:copy,headline:"Two cups",cta:"Visit"},
      style:"Garden",tokens:{accent:"#18533d",spacingPx:8}});
    expect(json).toBe(await doc.locator("pre").textContent());
    await doc.getByText("Markdown",{exact:true}).click();
    const md=await download(page,"md","design-brief");
    expect(md).toContain("## Design principles");
    expect(md).toContain("दो कप · 東京 & tea");
    expect(md).toBe(await doc.locator("pre").textContent());
    expect(requests.join(" ")).not.toContain("Two cups");
    expect(await page.evaluate(()=>document.body.scrollWidth)).toBe(width);
  });
}

test("Research gallery navigation and related listings",async({page})=>{
  await page.setViewportSize({width:375,height:850});
  await page.goto("/research");
  const gallery=page.locator(".rotunda:visible");
  await gallery.locator(".room").press("ArrowRight");
  await expect(gallery.locator("h2")).toHaveText("User interviews");
  await gallery.getByRole("button",{name:/Grid view/}).click();
  await expect(gallery.locator(".flat-art button")).toHaveCount(18);
  await gallery.getByRole("button",{name:"Market research"}).click();
  await page.getByLabel("Your question").fill("Where are customers underserved?");
  const json=await download(page,"json","market-landscape");
  expect(JSON.parse(json).question).toBe("Where are customers underserved?");
  await page.getByText("Explore related skills →").click();
  await expect(page.getByLabel("Filter category")).toHaveValue("Research");
  await expect(page.getByLabel("Search skills")).toHaveValue("market research");
  await expect(page.locator("article:visible h3")).toBeVisible();
});

test("Drag around the prompt gallery then export the selected prompt",async({page})=>{
  await page.goto("/prompts");
  const gallery=page.locator(".rotunda:visible");
  await gallery.locator(".room").scrollIntoViewIfNeeded();
  await page.evaluate(()=>document.fonts.ready);
  const box=(await gallery.locator(".room").boundingBox())!;
  const x=box.x+box.width*.5,y=box.y+box.height*.45;
  await page.mouse.move(x,y);await page.mouse.down();
  await page.mouse.move(x-102,y,{steps:8});await page.mouse.up();
  await expect(gallery.locator("h2")).toHaveText("Scroll story");
  await gallery.getByText("Open print ↗").click();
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

test("A site brief preserves page content and reading order",async({page})=>{
  await page.goto("/design");
  await page.getByText("Try an example").click();
  await page.getByRole("button",{name:"Move section 2 up"}).click();
  await page.locator(".page-tabs").getByText("Studio visits").click();
  const longCopy="A line of text. ".repeat(180);
  await page.getByRole("textbox",{name:"Body text",exact:true}).fill(longCopy);
  await page.getByText("Full preview").click();
  const body=page.locator(".mock p");
  expect(await body.evaluate(el=>el.clientHeight>=el.scrollHeight)).toBe(true);
  const site=JSON.parse(await download(page,"json","design-brief"));
  expect(site.pages[0].sections[0].kind).toBe("Steps");
  expect(site.pages[1].copy.body).toBe(longCopy);
  await page.locator(".document").getByText("Markdown",{exact:true}).click();
  const md=await download(page,"md","design-brief");
  expect(md).toContain("River Street Print Room");
  expect(md).toContain("### 1. Steps\n\n> From press to post");
  expect(md).toContain("### 2. Feature\n\n> Sunday stems");
  expect(md.indexOf("### 1. Steps")).toBeLessThan(md.indexOf("### 2. Feature"));
});
