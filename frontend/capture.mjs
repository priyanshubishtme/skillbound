// Capture only the local demo. Use an isolated context without cookies or account data.
import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import {fileURLToPath} from "node:url";

const folder=fileURLToPath(new URL("../docs/screens/",import.meta.url));
await mkdir(folder,{recursive:true});
const browser=await chromium.launch(process.platform==="win32"?{channel:"msedge"}:{});
try{
  const page=await browser.newPage({viewport:{width:1440,height:1060},reducedMotion:"reduce"});
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  async function open(tool){
    const response=await page.goto("http://127.0.0.1:3091/"+tool);
    if(!response.ok())throw Error(tool+" unavailable");
    await page.evaluate(()=>document.fonts.ready);
  }
  async function capture(name,selector){
    const view=selector?page.locator(selector):page;
    await view.screenshot({path:folder+name+".jpg",quality:87,animations:"disabled"});
    console.log("Saved",name)
  }
  await open("");
  await capture("welcome");
  await open("research");
  await page.locator(".room:visible canvas").waitFor();
  await page.locator(".framed:visible").waitFor({state:"hidden"});
  await page.waitForTimeout(900);
  await capture("research",".rotunda:visible");
  await open("library");
  await page.getByLabel("Search skills").fill("research");
  await page.getByRole("button",{name:"Select skill",exact:true}).waitFor();
  await page.locator(".discovery-modes").evaluate(el=>el.scrollIntoView({block:"start",behavior:"instant"}));
  await capture("library");
  await open("scan");
  await capture("phishing",".flight:visible");
  await open("design");
  await page.getByText("Fill empty form with an example",{exact:false}).click();
  await capture("design",".design-grid:visible");
  await page.setViewportSize({width:390,height:844});
  await open("find");
  await page.getByLabel("Skill keywords").waitFor();
  await capture("mobile");
  if(errors.length)throw Error(errors.join("\n"));
}finally{await browser.close()}
