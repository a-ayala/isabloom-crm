import type { Locator, Page } from "@playwright/test";
import { expect, openJob, submit, Then, When } from "./fixtures";

/** The state badge on an invoice row (Draft, Unpaid, Overdue, Paid or Void), not its buttons. */
const badge = (row: Locator) => row.locator("span.rounded-full");

/** The job page's row for the invoice of this amount. */
const jobInvoice = (page: Page, amount: string) =>
  page.locator("li").filter({ hasText: amount }).filter({ hasText: /INV-/ });

When(
  "I create a draft {string} invoice for {string} due {string}",
  async ({ page, world }, kind: string, amount: string, due: string) => {
    await openJob(page, world);
    await page.locator("#kind").selectOption({ label: kind });
    await page.locator("#amount").fill(amount);
    await page.locator("#dueOn").fill(due);
    await submit(page, page.getByRole("button", { name: "Create draft invoice" }));
  },
);

const ACTION = { sent: "Mark sent", paid: "Mark paid", void: "Void" } as const;
const actionButton = (scope: Locator | Page, to: string) =>
  scope.getByRole("button", { name: ACTION[to as keyof typeof ACTION], exact: true });

When("I mark the invoice {string}", async ({ page, world }, to: string) => {
  await openJob(page, world);
  await submit(page, actionButton(page, to));
});

When("I mark the invoice for {string} {string}", async ({ page, world }, amount: string, to: string) => {
  await openJob(page, world);
  await submit(page, actionButton(jobInvoice(page, amount), to));
});

Then("the job's invoice for {string} is {string}", async ({ page, world }, amount: string, state: string) => {
  await openJob(page, world);
  await expect(badge(jobInvoice(page, amount))).toHaveText(state);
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
  const link = page.getByRole("navigation", { name: "Invoice status" }).getByRole("link", { name: view, exact: true });
  await link.click();
  await expect(link).toHaveAttribute("aria-current", "page");
});

Then("the list shows an invoice for {string} marked {string}", async ({ page }, amount: string, state: string) => {
  await expect(badge(page.locator("main li").filter({ hasText: amount }))).toHaveText(state);
});

Then("the list shows {string}", async ({ page }, text: string) => {
  await expect(page.locator("main ul")).toContainText(text);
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
