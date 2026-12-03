import type { DataTable } from "playwright-bdd";
import type { Page } from "@playwright/test";
import { expect, openJob, submit, Then, trySubmit, When } from "./fixtures";

const quotesPanel = (page: Page) => page.locator("section").filter({ has: page.getByRole("heading", { name: "Quotes", exact: true }) });

/** Starts a new Quote on the job or contract and fills in its lines. Leaves the editor open. */
When("I quote:", async ({ page, world }, table: DataTable) => {
  await openJob(page, world);
  await submit(page, quotesPanel(page).getByRole("button", { name: "New quote" }));
  const rows = table.hashes();
  for (let i = 0; i < rows.length; i++) {
    if (i >= 2) await page.getByRole("button", { name: "+ Add a line" }).click();
    await page.locator(`#l${i}_desc`).fill(rows[i]!["line"]!);
    await page.locator(`#l${i}_price`).fill(rows[i]!["price"]!);
  }
});

When("I save the quote as {string}", async ({ page }, status: string) => {
  await page.locator("#status").selectOption({ label: status });
  await submit(page, page.getByRole("button", { name: "Save quote" }));
});

When("I try to save the quote as {string}", async ({ page }, status: string) => {
  await page.locator("#status").selectOption({ label: status });
  await trySubmit(page, page.getByRole("button", { name: "Save quote" }));
});

Then("the quote's total is {string}", async ({ page }, total: string) => {
  await expect(page.locator("[data-total]")).toHaveText(total);
});

Then("the job's quotes are:", async ({ page, world }, table: DataTable) => {
  await openJob(page, world);
  const rows = quotesPanel(page).locator("li");
  const want = table.hashes();
  await expect(rows).toHaveCount(want.length);
  for (let i = 0; i < want.length; i++) {
    await expect(rows.nth(i)).toContainText(want[i]!["quote"]!);
    await expect(rows.nth(i)).toContainText(want[i]!["total"]!);
    await expect(rows.nth(i)).toContainText(want[i]!["status"]!);
  }
});

When("I open the quote {string}", async ({ page, world }, title: string) => {
  await openJob(page, world);
  await quotesPanel(page).getByRole("link").filter({ hasText: title }).click();
  await page.waitForURL(/\/quotes\//);
});

Then("the job offers no quotes", async ({ page, world }) => {
  await openJob(page, world);
  await expect(quotesPanel(page)).toHaveCount(0);
});
