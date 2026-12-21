import {expect,test} from "@playwright/test";

test("Only Scan shows regional phishing data. Test switches comparison criteria.",async({page})=>{
  await page.setViewportSize({width:774,height:782});
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.goto("/scan");
  const map=page.locator(".flight:visible");
  await map.scrollIntoViewIfNeeded();
  await expect(map.locator("option")).toHaveCount(249);
  await expect(map.locator("output")).toHaveText("17.46% in Peru");
  await map.getByLabel("Explore a country").selectOption("IN");
  await expect(map.locator("output")).toContainText("Unpublished");
  await map.getByRole("button",{name:"2024"}).click();
  await map.getByLabel("Explore a country").selectOption({label:"Greece"});
  await expect(map.locator("output")).toHaveText("18.21% in Greece");
  await map.locator("svg g").first().click();
  await expect(map.locator("output")).toHaveText("19.06% in Peru");
  await expect(map.locator(".stat")).toHaveCount(3);
  await page.goto("/test");
  await expect(page.locator(".flight:visible")).toHaveCount(0);
  await page.locator(".scenarios").getByText("Boundary").click();
  await expect(page.getByText(/Set a limit/)).toBeVisible();
});
