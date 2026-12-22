import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";

test("Download a selected original without scanning or starting a build",async({page})=>{
  const events:string[]=[];
  page.on("request",r=>{if(r.method()==="POST")events.push(new URL(r.url()).pathname)});
  await page.goto("/library");
  await page.getByLabel("Search skills").fill("literature-map");
  await page.getByRole("button",{name:"Select skill",exact:true}).click();
  const list=page.locator("section.paper").filter({hasText:"Your selected skills"}).last();
  await list.getByText("Use or download",{exact:false}).click();
  await list.getByText("Preview without scanning").click();
  await expect(list.locator("pre")).toContainText("Group studies");
  const file=page.waitForEvent("download");
  await list.getByText("Download SKILL.md ↓").click();
  const download=await file;
  expect(download.suggestedFilename()).toBe("SKILL.md");
  expect(await readFile(await download.path(),"utf8")).toContain("name: literature-map");
  expect(events).toEqual(["/api/instructions"]);
  await page.getByText("Skip rating").click();
  await list.getByText("Use in prompt editor →").click();
  await expect(page.locator(".preview p")).toContainText("Group studies");
});

test("Render WebGL artwork and switch to accessible grid",async({page})=>{
  await page.goto("/prompts");
  const room=page.locator(".room:visible");
  await expect(room.locator("canvas")).toBeVisible();
  await expect(room.locator(".framed")).toHaveCount(0);
  expect(await room.locator("canvas").evaluate(c=>!!(c as HTMLCanvasElement).getContext("webgl2"))).toBeTruthy();
  await page.getByRole("button",{name:/Grid view/}).click();
  await expect(page.locator(".flat-art button:visible")).toHaveCount(13);
});

test("Drop a local answer into the example comparison and replace its grade",async({page})=>{
  await page.goto("/test");
  await page.getByText("Try a meeting notes test →").click();
  const box=page.getByLabel("Without skill",{exact:true});
  await expect(box).toBeVisible({timeout:30000});
  const transfer=await page.evaluateHandle(()=>{
    const data=new DataTransfer();
    data.items.add(new File(["Friday delivery"],"result.txt",{type:"text/plain"}));
    return data
  });
  await box.dispatchEvent("drop",{dataTransfer:transfer});
  await expect(box).toHaveValue("Friday delivery");
  await expect(page.getByLabel("With skill",{exact:true})).toHaveValue(/Noor/);
});

test("Drop a Markdown file and inspect the score calculation",async({page})=>{
  await page.goto("/scan");
  const transfer=await page.evaluateHandle(()=>{
    const data=new DataTransfer();
    data.items.add(new File(["Summarize the notes."],"notes.md",{type:"text/markdown"}));
    return data
  });
  await page.locator(".drop-file:visible").dispatchEvent("drop",{dataTransfer:transfer});
  await expect(page.locator(".breakdown:visible")).toContainText("0 base + 0 extra → 0 / 100",{timeout:30000});
});
