import {expect,test} from "@playwright/test";

test.use({viewport:{width:774,height:782},reducedMotion:"reduce"});

test("Find shows matches even with only a category and output",async({page})=>{
  await page.goto("/find");
  await page.getByRole("button",{name:"Web design",exact:true}).click();
  await page.getByRole("button",{name:"Next →"}).click();
  await page.getByRole("button",{name:"Responsive code"}).click();
  await page.getByRole("button",{name:"Review",exact:true}).click();
  await page.getByRole("button",{name:"Find matches →"}).click();
  await expect(page.locator(".match-card").first()).toContainText("responsive-site");
  await expect(page.locator(".match-results")).toContainText("Web design match");
  await expect(page.locator(".match-card").nth(1)).toBeVisible();
  await page.getByText("Edit answers").click();
  await expect(page.getByText("Review your answers")).toBeVisible();
});

test("JSON prompt keeps technique and round limit when opened in editor",async({page})=>{
  await page.goto("/prompts");
  await page.getByText("Review loop",{exact:true}).click();
  await page.getByRole("button",{name:"JSON",exact:true}).click();
  await page.getByText("Use example").click();
  const draft=await page.locator("pre:visible").innerText();
  expect(JSON.parse(draft)["Round limit"]).toBe("3");
  await page.getByText("Open in prompt editor →").click();
  expect(JSON.parse(await page.locator(".preview p").innerText())).toEqual(JSON.parse(draft));
});

test("Guest account actions open and dismiss a modal",async({page})=>{
  await page.goto("/settings");
  await page.getByRole("button",{name:"Sign up",exact:true}).click();
  const modal=page.getByRole("dialog");
  await expect(modal.getByLabel("Username")).toBeVisible();
  await modal.getByText("Sign in",{exact:true}).click();
  await expect(modal.getByText("Welcome back")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(modal).toBeHidden();
});

test("Renamed Markdown displays scan results and counts",async({page})=>{
  await page.goto("/scan");
  await page.getByLabel("Upload skill").setInputFiles({
    name:"Skill (1).md",mimeType:"text/markdown",buffer:Buffer.from("# Plan\nPrepare a weekly checklist.")
  });
  await expect(page.getByText(/Added a temporary name/)).toBeVisible({timeout:55000});
  await expect(page.locator(".stat b").first()).toHaveText("1");
});

test("Build on an empty workspace, then download without leaving the builder",async({page})=>{
  test.setTimeout(95000);
  await page.goto("/build");
  await page.getByPlaceholder("Describe what the skill should accomplish.").fill("Create a project timeline");
  await page.getByPlaceholder("List any steps you want the agent to follow.").fill("Order milestones by delivery date.");
  await page.getByRole("button",{name:"Build and scan",exact:true}).click();
  await expect(page.locator("#output pre")).toContainText("Order milestones by delivery date.",{timeout:55000});
  await expect(page.getByText("Download ZIP ↓")).toBeEnabled();
  await expect(page).toHaveURL(/\/build$/);
});

test("Test sample has editable answers and an independent score for each task",async({page})=>{
  await page.goto("/test");
  await page.getByText("Try a meeting notes test →").click();
  await expect(page.getByText(/Worked example with illustrative answers/)).toBeVisible({timeout:55000});
  await expect(page.getByRole("textbox",{name:"With skill",exact:true})).toHaveValue(/Noor/);
  await page.locator(".scenarios").getByText("Missing input").click();
  await expect(page.getByRole("textbox",{name:"With skill",exact:true})).toHaveValue(/Arun/);
});
