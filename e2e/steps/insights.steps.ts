import { expect, expectNoError, Then, When } from "./fixtures";

When("insights are gathered", async ({ page }) => {
  await page.goto("/settings");
  await page.getByRole("button", { name: "Gather now" }).click();
  await expectNoError(page);
});

Then("insights hold {string}", async ({ page }, text: string) => {
  await page.goto("/settings");
  await expect(page.locator("[data-insights]")).toContainText(text);
});
