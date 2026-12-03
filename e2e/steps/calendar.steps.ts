import { expect, submit, Then, trySubmit, When } from "./fixtures";
import type { Page } from "@playwright/test";

// The month grid shows at most four entries a day ("+2 more" after that). The month list
// below it is only shown on small screens and has no per-day hook yet, so these steps read
// the grid: keep a scenario's days to four entries or fewer.

/** Opens the calendar on the month of a date and returns that day's cell. */
async function dayCell(page: Page, date: string) {
  await page.goto(`/calendar?m=${date.slice(0, 7)}`);
  const cell = page.locator(`[data-date="${date}"]`);
  await expect(cell).toBeVisible(); // so "doesn't show" can't pass on a day that isn't there
  return cell;
}

Then("the calendar shows {string} on {string}", async ({ page }, text: string, date: string) => {
  await expect(await dayCell(page, date)).toContainText(text);
});

Then("the calendar doesn't show {string} on {string}", async ({ page }, text: string, date: string) => {
  await expect(await dayCell(page, date)).not.toContainText(text);
});

Then("the calendar shows {string} visits on {string} and {string}", async ({ page }, where: string, a: string, b: string) => {
  for (const date of [a, b]) await expect(await dayCell(page, date)).toContainText(`${where} visit`);
});

async function blockOut(page: Page, from: string, to: string, note: string) {
  await page.goto("/calendar");
  await page.locator("#off-from").fill(from);
  await page.locator("#off-to").fill(to);
  await page.locator("#off-note").fill(note);
  return page.getByRole("button", { name: "Block out" });
}

When("I block out {string} to {string} as {string}", async ({ page }, from: string, to: string, note: string) => {
  await submit(page, await blockOut(page, from, to, note));
});

When("I try to block out {string} to {string} as {string}", async ({ page }, from: string, to: string, note: string) => {
  await trySubmit(page, await blockOut(page, from, to, note));
});

When("I remove the time off {string}", async ({ page }, note: string) => {
  await page.goto("/calendar");
  await submit(page, page.locator("[data-time-off] li").filter({ hasText: note }).getByRole("button", { name: "Remove" }));
});

Then("{string} is blocked out", async ({ page }, date: string) => {
  await page.goto(`/calendar?m=${date.slice(0, 7)}`);
  await expect(page.locator(`[data-date="${date}"]`)).toHaveAttribute("data-off", "");
});

Then("{string} is not blocked out", async ({ page }, date: string) => {
  await page.goto(`/calendar?m=${date.slice(0, 7)}`);
  await expect(page.locator(`[data-date="${date}"]`)).not.toHaveAttribute("data-off");
});
