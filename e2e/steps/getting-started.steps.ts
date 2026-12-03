import { expect, Then, When } from "./fixtures";

/** The buttons an empty dashboard offers, in order. */
const firstSteps = (page: import("@playwright/test").Page) => page.locator("main section a");

Then("the dashboard's first step is {string}", async ({ page }, label: string) => {
  await expect(firstSteps(page).first()).toHaveText(label);
});

Then("the dashboard also offers {string}", async ({ page }, label: string) => {
  await expect(firstSteps(page).filter({ hasText: label })).toBeVisible();
});

When("I choose {string} on the dashboard", async ({ page }, label: string) => {
  await firstSteps(page).filter({ hasText: label }).click();
});

Then("I'm on the {string} form", async ({ page }, title: string) => {
  const panel = page.locator("section", { has: page.getByRole("heading", { name: title }) });
  await expect(panel.locator("form")).toBeInViewport();
});

When("I start a new job", async ({ page }) => {
  await page.goto("/jobs/new");
});

When("I choose {string} as the client", async ({ page }, name: string) => {
  await page.getByLabel("Client", { exact: true }).selectOption({ label: name });
});

Then("I'm asked for the new client's name", async ({ page }) => {
  await expect(page.getByLabel("New client's name")).toBeVisible();
});

Then("I'm not asked for a new client's name", async ({ page }) => {
  await expect(page.getByLabel("New client's name")).toBeHidden();
});

When("I pick {string} as the type", async ({ page }, type: string) => {
  await page.locator("label").filter({ hasText: new RegExp(`^${type}$`) }).click();
});

When("I type {string} as the new client's name", async ({ page }, name: string) => {
  await page.getByLabel("New client's name").fill(name);
});

Then("the job title says {string}", async ({ page }, title: string) => {
  await expect(page.getByLabel("Job title")).toHaveValue(title);
});
