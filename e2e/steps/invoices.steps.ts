import { expect, expectNoError, openJob, Then, When } from "./fixtures";

When(
  "I create a draft {string} invoice for {string} due {string}",
  async ({ page, world }, kind: string, amount: string, due: string) => {
    await openJob(page, world);
    await page.locator("#kind").selectOption({ label: kind });
    await page.locator("#amount").fill(amount);
    await page.locator("#dueOn").fill(due);
    await page.getByRole("button", { name: "Create draft invoice" }).click();
    await expectNoError(page);
  },
);

const ACTION = { sent: "Mark sent", paid: "Mark paid", void: "Void" } as const;
When("I mark the invoice {string}", async ({ page, world }, to: string) => {
  await openJob(page, world);
  await page.getByRole("button", { name: ACTION[to as keyof typeof ACTION], exact: true }).click();
  await expectNoError(page);
});

Then("the job's invoice for {string} is {string}", async ({ page, world }, amount: string, state: string) => {
  await openJob(page, world);
  const row = page.locator("li").filter({ hasText: amount }).filter({ hasText: /INV-/ });
  await expect(row).toContainText(state);
});

Then("the suggested invoice is a {string} with no amount filled in", async ({ page, world }, kind: string) => {
  await openJob(page, world);
  await expect(page.locator("#kind option:checked")).toHaveText(kind);
  await expect(page.locator("#amount")).toHaveValue("");
});

Then("the suggested invoice is a {string} for {string}", async ({ page, world }, kind: string, amount: string) => {
  await openJob(page, world);
  await expect(page.locator("#kind option:checked")).toHaveText(kind);
  await expect(page.locator("#amount")).toHaveValue(amount);
});

When("I open the {string} invoices", async ({ page }, view: string) => {
  await page.goto("/invoices");
  await page.getByRole("navigation", { name: "Invoice status" }).getByRole("link", { name: view, exact: true }).click();
});

Then("the list shows an invoice for {string} marked {string}", async ({ page }, amount: string, state: string) => {
  await expect(page.locator("main li").filter({ hasText: amount })).toContainText(state);
});

Then("the list is empty", async ({ page }) => {
  await expect(page.locator("main")).toContainText("No invoices here.");
});

When("I open the dashboard", async ({ page }) => {
  await page.goto("/");
});

Then("the dashboard's {string} is {string}", async ({ page }, label: string, value: string) => {
  await expect(page.locator(`[data-stat="${label}"]`)).toContainText(value);
});
