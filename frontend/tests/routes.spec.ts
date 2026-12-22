import { test, expect } from "@playwright/test";

for(const width of [375,1440]){
  test("Check tool pages and shelf controls at "+width, async({page})=>{
    await page.setViewportSize({width,height:850});
    const errors:string[]=[];
    page.on("pageerror",e=>errors.push(e.message));
    for(const route of ["find","library","scan","build","test","prompts","settings"]){
      const response=await page.goto("/"+route);
      expect(response?.status()).toBe(200);
      if(width<860) await page.getByText("All tools").click();
      await expect(page.locator(".tabs [aria-current]")).toHaveAttribute("href","/"+route);
      expect(await page.evaluate(()=>document.body.scrollWidth)).toBe(width);
      if(width<860) await page.getByText("Close ×").first().click();
      if(route==="library"){
        await page.locator(".shelf").focus();
        await page.keyboard.press("ArrowRight");
        await expect(page.locator(".studio article:visible h3")).toHaveText("responsive-site");
        await page.getByText("Read more").click();
        await expect(page.getByRole("dialog")).toBeVisible();
        await page.keyboard.press("Escape");
        await page.getByText(/Optional example/).click();
        await page.getByRole("button",{name:"Select this pair"}).click();
        await expect(page.getByText("Scan selected (2)",{exact:false})).toBeEnabled();
        await page.getByLabel("Search skills").fill("simplified english");
        await expect(page.locator(".studio article:visible h3")).toHaveText("asd-ste100");
        await page.getByLabel("Search skills").fill("");
        await page.getByText("List view").click();
        await page.getByLabel("Search skills").fill("campaign");
        await expect(page.locator(".studio article:visible h3")).toHaveText("campaign-brief");
      }
      if(route==="prompts"){
        await page.getByRole("button",{name:/Cinematic hero/}).click();
        await page.getByLabel("Who is it for?").fill("Illustrators");
        await expect(page.locator("pre:visible")).toContainText("Illustrators");
        await expect(page.locator("pre:visible")).toContainText("muted video");
      }
    }
    expect(errors).toEqual([]);
  });
}
