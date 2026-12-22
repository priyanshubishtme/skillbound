import {expect,test} from "@playwright/test";

test("Phone users can start a draft and navigate with a keyboard",async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.goto("/build");
  const task=page.getByPlaceholder("Describe what the skill should accomplish.");
  await expect(task).toBeInViewport({ratio:1});
  await expect(page.getByLabel("Folder name")).toBeInViewport({ratio:1});
  await task.fill("Review draft");
  await page.getByRole("button",{name:/All tools/}).press("Enter");
  await page.getByRole("link",{name:/Library/}).first().press("Enter");
  await expect(page).toHaveTitle("Library · Skillbound");
  await expect(page.locator("#studio h1")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button",{name:/Featured shelf/})).toBeFocused();
  await page.goBack();
  await expect(page).toHaveTitle("Build · Skillbound");
  await expect(page.locator("#studio h1")).toBeFocused();
  await expect(task).toHaveValue("Review draft");
});

test("Admin waits for session verification before showing account actions",async({page})=>{
  let release!:()=>void;
  const delayed=new Promise<void>(resolve=>{release=resolve});
  await page.route("**/api/session",async route=>{
    await delayed;
    await route.fulfill({json:{username:"",hosted:false}});
  });
  await page.goto("/admin");
  await expect(page).toHaveTitle("Admin · Skillbound");
  await expect(page.getByRole("status")).toContainText("Checking access");
  await expect(page.locator("form")).toHaveCount(0);
  release();
  await expect(page.locator("input[name=password]")).toBeVisible();
});

test("All eight questionnaire buttons expose their visible labels",async({page})=>{
  await page.goto("/find");
  const stages=page.locator(".timeline button");
  await expect(stages).toHaveCount(8);
  for(const step of await stages.all()){
    await expect(step).toHaveAccessibleName((await step.innerText()).replace(/\s+/g," ").trim());
  }
});
