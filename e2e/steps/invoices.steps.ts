import type { Locator, Page } from "@playwright/test";
import { expect, openWedding, submit, Then, When } from "./fixtures";

/** The state badge on an invoice row (Draft, Unpaid, Overdue, Paid or Void), not its buttons. */
const badge = (row: Locator) => row.locator("span.rounded-full");

/** The wedding page's row for the invoice of this amount. */
const weddingInvoice = (page: Page, amount: string) => page.locator("[data-invoice]").filter({ hasText: amount });

When(
  "I create a draft {string} invoice for {string} due {string}",
  async ({ page, world }, kind: string, amount: string, due: string) => {
    await openWedding(page, world);
    await page.locator("#kind").selectOption({ label: kind });
    await page.locator("#amount").fill(amount);
    await page.locator("#dueOn").fill(due);
    await submit(page, page.getByRole("button", { name: "Create draft invoice" }));
  },
);

/** How each move is made from an invoice row. "Paid" opens "Paid on…" and records today. */
async function move(page: Page, row: Locator, to: string) {
  if (to === "paid") {
    await row.getByText("Paid on…").click();
    return submit(page, row.getByRole("button", { name: "Mark paid" }));
  }
  const button = { sent: "Send", "paid through Stripe": "Simulate payment", void: "Void" }[to];
  if (!button) throw new Error(`No way to mark an invoice "${to}".`);
  await submit(page, row.getByRole("button", { name: button, exact: true }));
}

When("I mark the invoice {string}", async ({ page, world }, to: string) => {
  await openWedding(page, world);
  await move(page, page.locator("[data-invoice]").last(), to);
});

When("I mark the invoice for {string} {string}", async ({ page, world }, amount: string, to: string) => {
  await openWedding(page, world);
  await move(page, weddingInvoice(page, amount), to);
});

Then("the wedding's invoice for {string} is {string}", async ({ page, world }, amount: string, state: string) => {
  await openWedding(page, world);
  await expect(badge(weddingInvoice(page, amount))).toHaveText(state);
});

Then("the wedding's invoice for {string} shows {string}", async ({ page, world }, amount: string, text: string) => {
  await openWedding(page, world);
  await expect(weddingInvoice(page, amount)).toContainText(text);
});

Then("the suggested invoice is a {string} with no amount filled in", async ({ page, world }, kind: string) => {
  await openWedding(page, world);
  await expect(page.locator("#kind option:checked")).toHaveText(kind);
  await expect(page.locator("#amount")).toHaveValue("");
});

Then("the suggested invoice is a {string} for {string}", async ({ page, world }, kind: string, amount: string) => {
  await openWedding(page, world);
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
  await expect(badge(page.locator("main [data-invoice]").filter({ hasText: amount }))).toHaveText(state);
});

Then("the list shows {string}", async ({ page }, text: string) => {
  await expect(page.locator("main ul")).toContainText(text);
});

Then("the list is empty", async ({ page }) => {
  await expect(page.locator("main")).toContainText("No invoices here.");
});
