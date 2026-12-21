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
