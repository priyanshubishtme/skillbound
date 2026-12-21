import {expect,test} from "@playwright/test";

test("Draw the three legs, return to the first task, and switch scenarios",async({page})=>{
  await page.setViewportSize({width:375,height:820});
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.goto("/test");
  const map=page.locator(".flight:visible");
  const current=map.locator("[data-active=true]");
  await expect(current).toContainText("Typical task");
  await expect(current).toContainText("Missing input");
  await expect(current).toContainText("Boundary");
  await expect(current).toContainText("Typical task");
  await map.getByText("Boundary").click();
  await expect(current).toContainText("Boundary");
  await expect(map.locator(".leg")).toHaveCount(3);
  await expect(map.getByText("Pending")).toHaveCount(3);
  await expect(map.locator(".waypoints button").last()).toHaveAttribute("aria-pressed","true");
});
