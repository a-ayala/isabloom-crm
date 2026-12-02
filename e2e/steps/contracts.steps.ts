import { expect, expectNoError, openJob, When } from "./fixtures";

When("I pause the contract from {string} to {string}", async ({ page, world }, from: string, to: string) => {
  await openJob(page, world);
  await page.locator("#p-from").fill(from);
  await page.locator("#p-to").fill(to);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await expectNoError(page);
});

When("I move the visit on {string} to {string}", async ({ page, world }, from: string, to: string) => {
  await openJob(page, world);
  await page.locator("#m-from").selectOption(from);
  await page.locator("#m-to").fill(to);
  await page.locator("form:has(#m-from)").getByRole("button", { name: "Move" }).click();
  await expectNoError(page);
  await expect(page.locator("main")).toContainText("(moved)");
});
