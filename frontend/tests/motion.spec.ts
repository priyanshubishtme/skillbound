import {expect,test} from "@playwright/test";

test("Draw the three legs, return to India, and switch scenarios",async({page})=>{
  await page.setViewportSize({width:375,height:820});
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.goto("/test");
  const map=page.locator(".flight:visible");
  const current=map.locator("[data-active=true]");
  await expect(current).toContainText("India");
  await expect(current).toContainText("Japan");
  await expect(current).toContainText("Brazil");
  await expect(current).toContainText("India");
  await map.getByText("Boundary").click();
  await expect(current).toContainText("Brazil");
  await expect(map.locator(".leg")).toHaveCount(3);
  await expect(map.getByText("Pending")).toHaveCount(3);
  await expect(map.locator(".waypoints button").last()).toHaveAttribute("aria-pressed","true");
});
