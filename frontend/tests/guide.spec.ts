import {expect,test} from "@playwright/test";

test("Read the field guide and open the full directory",async({page})=>{
  await page.setViewportSize({width:375,height:812});
  await page.goto("/guide");
  await expect(page.locator(".reading section")).toHaveCount(6);
  await expect(page.getByText("32 or 12")).toBeVisible();
  expect(await page.evaluate(()=>document.body.scrollWidth)).toBe(375);
  await page.getByText("Browse skills →").click();
  await page.getByText(/Popular searches/).click();
  await page.getByRole("button",{name:"WordPress",exact:true}).click();
  await expect(page.getByText(/1–12 of/)).toBeVisible();
  await page.getByText("Next 12 →").click();
  await expect(page.getByText(/13–24 of/)).toBeVisible();
  await page.getByRole("button",{name:"UI UX Pro Max",exact:true}).click();
  await expect(page.locator("article:visible")).toContainText("nextlevelbuilder");
  await page.getByText("Large package?",{exact:false}).click();
  await expect(page.getByText("Check SKILL.md only")).toBeVisible();
});

test("Generate the WordPress workshop skill and a test plan",async({page})=>{
  test.setTimeout(95000);
  await page.goto("/prompts");
  await page.getByRole("button",{name:/WordPress bakery/}).click();
  await page.getByText("Use example",{exact:true}).click();
  await expect(page.locator("pre:visible")).toContainText("neighborhood bakery");
  await page.getByText("Use task in builder →").click();
  await page.getByLabel("Folder name").fill("bakery-block-theme");
  await page.getByLabel(/Include a personalized/).check();
  await page.getByRole("button",{name:"Build and scan",exact:true}).click();
  await expect(page.locator("#output pre")).toContainText("editable core blocks",{timeout:60000});
  await expect(page.locator("#output pre")).toContainText("375, 774 and 1440");
  await expect(page.locator("#output").getByText("TESTS.md",{exact:true}).first()).toBeVisible();
  await expect(page.getByText("Download ZIP ↓")).toBeEnabled();
});
