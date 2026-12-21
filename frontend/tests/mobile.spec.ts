import {test,expect} from "@playwright/test";

test("Open a sample, edit its exact text and download it on a small phone", async({page})=>{
  await page.setViewportSize({width:320,height:712});
  await page.goto("/");
  await page.locator(".intro a").click();
  await expect(page).toHaveURL(/\/find$/);
  await page.getByText("All tools").click();
  await page.getByRole("link",{name:"Prompt templates"}).click();
  await page.getByText("Use example").click();
  await page.getByText("Open in prompt editor").click();
  await expect(page).toHaveURL(/\/brief$/);
  await expect(page.locator(".preview p")).toContainText("virtual science library");
  await page.getByText("Edit full preview").click();
  await page.getByLabel("Final prompt").fill("Plan a compact library with accessible controls.");
  await page.getByRole("button",{name:"Done"}).click();
  await expect(page.locator(".preview p")).toHaveText("Plan a compact library with accessible controls.");
  const download=page.waitForEvent("download");
  await page.getByText("Download .txt").click();
  expect((await download).suggestedFilename()).toBe("my-prompt.txt");
  await page.getByText("All tools").click();
  await page.getByRole("link",{name:"Settings"}).click();
  await expect(page.getByText("Key-free mode")).toBeVisible();
});

test("Invalid GitHub location fails visibly without a scan",async({page})=>{
  await page.goto("/scan");
  await page.getByLabel("Public GitHub folder").fill("https://example.com/skills");
  await page.getByRole("button",{name:"Scan link"}).click();
  await expect(page.locator("#studio").getByRole("alert")).toContainText("public GitHub");
  await expect(page.getByText("No scan yet")).toBeVisible();
});

