import { expect, Then, When } from "./fixtures";

/** The buttons an empty dashboard offers, in order. */
const firstSteps = (page: import("@playwright/test").Page) => page.locator("main section a");

When("I open the dashboard", async ({ page }) => {
  await page.goto("/");
});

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

Then("the dashboard's {string} is {string}", async ({ page }, label: string, value: string) => {
  await expect(page.locator(`[data-stat="${label}"]`)).toContainText(value);
});

Then("the {string} folder on the Studio holds {int}", async ({ page }, folder: string, count: number) => {
  await page.goto("/");
  const box = page.locator("[data-section=folders] [data-folder]").filter({ hasText: folder });
  await expect(box.locator("[data-count]")).toHaveText(String(count));
});

Then("the desk shows {string}", async ({ page }, name: string) => {
  await expect(page.locator("[data-section=attention]")).toContainText(name);
});
