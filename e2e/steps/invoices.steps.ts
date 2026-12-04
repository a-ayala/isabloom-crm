import type { Locator, Page } from "@playwright/test";
import { coupleId, expect, openEntry, submit, Then, When } from "./fixtures";

/** The state badge on an invoice row in the Invoices list (Draft, Unpaid, Overdue, Paid or Void), not its buttons. */
const badge = (row: Locator) => row.locator("span.rounded-full");

When(
  "I create a draft {string} invoice for {string} due {string}",
  async ({ page, world }, kind: string, amount: string, due: string) => {
    await page.goto(`/invoices/new?couple=${coupleId(world)}&type=stripe`);
    await page.locator("#kind").selectOption({ label: kind });
    await page.locator("#amount").fill(amount);
    await page.locator("#dueOn").fill(due);
    await submit(page, page.getByRole("button", { name: "Create draft invoice" }));
  },
);

/**
 * How each move is made from an open invoice. "Paid" opens "Paid on…" and records today; on a
 * wedding invoice, "deposit paid" and "balance paid" do the same for each part.
 */
async function move(page: Page, to: string) {
  const byHand = { paid: ["Paid on…", "Mark paid"], "deposit paid": ["Deposit paid on…", "Mark deposit paid"], "balance paid": ["Balance paid on…", "Mark balance paid"] }[to];
  if (byHand) {
    await page.getByText(byHand[0]!, { exact: true }).click();
    return submit(page, page.getByRole("button", { name: byHand[1]!, exact: true }));
  }
  const button = { sent: "Send", "marked sent": "Mark sent", "paid through Stripe": "Simulate payment", void: "Void" }[to];
  if (!button) throw new Error(`No way to mark an invoice "${to}".`);
  await submit(page, page.getByRole("button", { name: button, exact: true }));
}

When("I mark the invoice {string}", async ({ page, world }, to: string) => {
  await openEntry(page, world, "Invoice");
  await move(page, to);
});

When("I mark the invoice for {string} {string}", async ({ page, world }, amount: string, to: string) => {
  await openEntry(page, world, "Invoice", amount);
  await move(page, to);
});

Then("the couple's invoice for {string} is {string}", async ({ page, world }, amount: string, state: string) => {
  await openEntry(page, world, "Invoice", amount);
  await expect(page.locator("[data-invoice-state]")).toHaveText(state);
});

Then("the couple's invoice for {string} shows {string}", async ({ page, world }, amount: string, text: string) => {
  await openEntry(page, world, "Invoice", amount);
  await expect(page.locator("[data-invoice]")).toContainText(text);
});

Then("the suggested invoice is a {string} with no amount filled in", async ({ page, world }, kind: string) => {
  await page.goto(`/invoices/new?couple=${coupleId(world)}&type=stripe`);
  await expect(page.locator("#kind option:checked")).toHaveText(kind);
  await expect(page.locator("#amount")).toHaveValue("");
});

Then("the suggested invoice is a {string} for {string}", async ({ page, world }, kind: string, amount: string) => {
  await page.goto(`/invoices/new?couple=${coupleId(world)}&type=stripe`);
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

When(
  "I create a draft wedding invoice for {string} with a deposit of {string} due {string} and the balance due {string}",
  async ({ page, world }, total: string, deposit: string, depositDue: string, due: string) => {
    await page.goto(`/invoices/new?couple=${coupleId(world)}&type=wedding`);
    await page.locator("#amount").fill(total);
    await page.locator("#deposit").fill(deposit);
    await page.locator("#depositDueOn").fill(depositDue);
    await page.locator("#dueOn").fill(due);
    await submit(page, page.getByRole("button", { name: "Create draft invoice" }));
  },
);

Then("a new invoice offers a wedding invoice of {string} with a deposit of {string}", async ({ page, world }, total: string, deposit: string) => {
  await page.goto(`/invoices/new?couple=${coupleId(world)}`);
  await expect(page.getByRole("navigation", { name: "Invoice type" }).locator("[aria-current=page]")).toHaveText("Wedding invoice");
  await expect(page.locator("#amount")).toHaveValue(total);
  await expect(page.locator("#deposit")).toHaveValue(deposit);
});

Then("the invoice's {string} shows {string}", async ({ page }, part: string, text: string) => {
  await expect(page.locator(`[data-payment="${part.toLowerCase()}"] [data-payment-state]`)).toHaveText(text);
});

Then("the invoice's {string} is marked paid", async ({ page }, part: string) => {
  await expect(page.locator(`[data-payment="${part.toLowerCase()}"] [data-payment-state]`)).toHaveText(/^Paid /);
});

Then("the printed invoice shows {string} due now", async ({ page, world }, amount: string) => {
  await openEntry(page, world, "Invoice");
  await page.getByRole("link", { name: "Print page" }).click();
  await expect(page.locator("[data-due-now]")).toHaveText(amount);
});

When("I make the invoice PDF", async ({ page, world }) => {
  await openEntry(page, world, "Invoice");
  await submit(page, page.getByRole("button", { name: /^Make PDF/ }));
});

Then("the invoice has one PDF named {string}", async ({ page }, name: string) => {
  const link = page.locator("[data-pdf-link]");
  await expect(link).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Make PDF again" })).toBeVisible();
  const response = await page.request.get((await link.getAttribute("href"))!);
  expect(response.headers()["content-type"]).toBe("application/pdf");
  expect(response.headers()["content-disposition"]).toContain(name);
  expect((await response.body()).subarray(0, 5).toString()).toBe("%PDF-");
});
