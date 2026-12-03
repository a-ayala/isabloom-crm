import { expect, submit, Then, When } from "./fixtures";

When("insights are gathered", async ({ page }) => {
  await page.goto("/settings");
  await submit(page, page.getByRole("button", { name: "Gather now" }));
});

Then("insights hold {string}", async ({ page }, text: string) => {
  await page.goto("/settings");
  await expect(page.locator("[data-insights]")).toContainText(text);
});
