import type { Locator, Page } from "@playwright/test";
import { coupleId, expect, openPaper, submit, Then, When } from "./fixtures";

/** The state badge on an invoice row in the Invoices list (Draft, Unpaid, Overdue, Paid or Void), not its buttons. */
const badge = (row: Locator) => row.locator("span.rounded-full");

When(
  "I create a draft {string} invoice for {string} due {string}",
  async ({ page, world }, kind: string, amount: string, due: string) => {
    await page.goto(`/invoices/new?couple=${coupleId(world)}`);
    await page.locator("#kind").selectOption({ label: kind });
    await page.locator("#amount").fill(amount);
    await page.locator("#dueOn").fill(due);
    await submit(page, page.getByRole("button", { name: "Create draft invoice" }));
  },
);

/** How each move is made from an open invoice. "Paid" opens "Paid on…" and records today. */
async function move(page: Page, to: string) {
  if (to === "paid") {
    await page.getByText("Paid on…").click();
    return submit(page, page.getByRole("button", { name: "Mark paid" }));
  }
  const button = { sent: "Send", "paid through Stripe": "Simulate payment", void: "Void" }[to];
  if (!button) throw new Error(`No way to mark an invoice "${to}".`);
  await submit(page, page.getByRole("button", { name: button, exact: true }));
}

When("I mark the invoice {string}", async ({ page, world }, to: string) => {
  await openPaper(page, world, "Invoice");
  await move(page, to);
});

When("I mark the invoice for {string} {string}", async ({ page, world }, amount: string, to: string) => {
  await openPaper(page, world, "Invoice", amount);
  await move(page, to);
});

Then("the couple's invoice for {string} is {string}", async ({ page, world }, amount: string, state: string) => {
  await openPaper(page, world, "Invoice", amount);
  await expect(page.locator("[data-invoice-state]")).toHaveText(state);
});

Then("the couple's invoice for {string} shows {string}", async ({ page, world }, amount: string, text: string) => {
  await openPaper(page, world, "Invoice", amount);
  await expect(page.locator("[data-invoice]")).toContainText(text);
});

Then("the suggested invoice is a {string} with no amount filled in", async ({ page, world }, kind: string) => {
  await page.goto(`/invoices/new?couple=${coupleId(world)}`);
  await expect(page.locator("#kind option:checked")).toHaveText(kind);
  await expect(page.locator("#amount")).toHaveValue("");
});

Then("the suggested invoice is a {string} for {string}", async ({ page, world }, kind: string, amount: string) => {
  await page.goto(`/invoices/new?couple=${coupleId(world)}`);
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
