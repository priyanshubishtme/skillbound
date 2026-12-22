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

test("Phone quick links lead to Find and its back button returns home",async({page})=>{
  await page.setViewportSize({width:375,height:740});
  await page.goto("/scan");
  const bar=page.getByRole("navigation",{name:"Quick access"});
  await bar.getByText("Find").click();
  await expect(page).toHaveURL(/find$/);
  await page.locator(".back-tool").click();
  await expect(page).toHaveURL(/dashboard$/);
  await expect(bar.getByText("Home")).toHaveAttribute("aria-current","page");
});

test("Owner filters members and confirms access changes",async({page})=>{
  await page.setViewportSize({width:375,height:800});
  await page.route("**/api/session",route=>route.fulfill({json:{username:"owner",hosted:true}}));
  await page.route("**/api/admin",route=>route.fulfill({json:{
    settings:{headline:"Skills",intro:"Explore",accent:"#123456",batches:[],templates:[]},
    counts:{Research:7},version:1,snapshot:{indexed:7,local:false,saved:0}
  }}));
  await page.route("**/api/admin/members",route=>route.fulfill({json:route.request().method()==="POST"
    ?route.request().postDataJSON():[{name:"reader",enabled:true},{name:"writer",enabled:true}]}));
  await page.goto("/admin");
  await page.getByText("Member access",{exact:true}).click();
  await page.getByLabel("Search members").fill("read");
  await expect(page.getByText("writer",{exact:true})).toHaveCount(0);
  page.once("dialog",dialog=>dialog.accept());
  await page.getByRole("button",{name:"Disable",exact:true}).click();
  await expect(page.getByText("Disabled",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Enable",exact:true}).click();
  await expect(page.getByText("Active",{exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});
