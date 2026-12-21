import {expect,test} from "@playwright/test";

test("Only Scan shows an illustrated flight. Test switches comparison criteria.",async({page})=>{
  await page.setViewportSize({width:774,height:782});
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.goto("/scan");
  const map=page.locator(".flight:visible");
  await map.scrollIntoViewIfNeeded();
  await expect(map.locator(".leg")).toHaveCount(3);
  await expect(map.locator(".stat")).toHaveCount(3);
  await page.goto("/test");
  await expect(page.locator(".flight:visible")).toHaveCount(0);
  await page.locator(".scenarios").getByText("Boundary").click();
  await expect(page.getByText(/Set a limit/)).toBeVisible();
});
