import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

for (const width of [375, 1440]) {
  test("Navigate the walkthrough at " + width, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", line => {
      if (line.type() === "error") errors.push(line.text());
    });
    await page.setViewportSize({ width, height: 850 });
    const response = await page.goto("/");
    expect(response?.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width);
    await expect(page.locator("header a[href='/dashboard']")).toBeVisible();
    await expect(page.locator(".connector:visible")).toHaveCount(4);
    await page.locator("nav").getByText("How it works").click();
    await expect(page.locator("#how-title")).toBeInViewport();
    await page.getByRole("button", { name: "Check" }).click();
    await expect(page.getByText(/private notes/)).toBeVisible();
    await page.getByText("What is an agent skill?", { exact: true }).click();
    await expect(page.getByText(/set of reusable instructions/)).toBeVisible();
    await page.getByText("Back to top").click();
    await expect(page.locator("h1")).toBeInViewport();
    await page.locator(".intro a").click();
    await expect(page.locator("#studio")).toBeInViewport();
    expect(errors).toEqual([]);
  });
}

for (const path of ["/brief"]) {
  test("Download a private prompt from " + path, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    const download = page.getByRole("button", { name: "Download .txt" });
    await expect(download).toBeDisabled();
    await page.locator("#task").fill("   ");
    await expect(download).toBeDisabled();
    const requests: string[] = [];
    page.on("request", req => requests.push(req.url() + req.postData()));
    await page.locator("#task").fill("Write my zebra checklist");
    await page.locator(".editor").getByText("Cursor", { exact: true }).click();
    const file = page.waitForEvent("download");
    await download.focus();
    await page.keyboard.press("Enter");
    const result = await file;
    expect(result.suggestedFilename()).toBe("my-prompt.txt");
    const text = await readFile(await result.path(), "utf8");
    expect(text).toContain("I’m using Cursor.");
    expect(text).toContain("Write my zebra checklist");
    expect(requests.join("")).not.toContain("zebra");
  });
}

test("Build and copy a prompt with all three details", async ({ page }) => {
  await page.addInitScript(() => {
    let value = "";
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text: string) => { value = text; },
        readText: async () => value,
      },
    });
  });
  await page.goto("/brief");
  await page.getByRole("button", { name: "Review code" }).click();
  await page.getByRole("button", { name: "Codex" }).click();
  await page.locator("#rule").fill("Leave my files unchanged.");
  await expect(page.locator(".meter strong")).toHaveText("3 / 10");
  await page.getByRole("button", { name: "Copy prompt" }).click();
  await expect(page.locator(".preview [role=status]")).toContainText("Copied");
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain("Review my changes");
  expect(copied).toContain("Codex");
  expect(copied).toContain("Leave my files unchanged.");
});
