import { expect, Then, When } from "./fixtures";
import type { Page } from "@playwright/test";

const day = (page: Page, date: string) => page.locator(`[data-date="${date}"]`);
const openMonth = (page: Page, date: string) => page.goto(`/calendar?m=${date.slice(0, 7)}`);

When("I open the calendar for {string}", async ({ page }, month: string) => {
  await page.goto(`/calendar?m=${month}`);
});

Then("the calendar shows {string} on {string}", async ({ page }, text: string, date: string) => {
  if (!page.url().includes(`m=${date.slice(0, 7)}`)) await openMonth(page, date);
  await expect(day(page, date)).toContainText(text);
});

Then("the calendar doesn't show {string} on {string}", async ({ page }, text: string, date: string) => {
  if (!page.url().includes(`m=${date.slice(0, 7)}`)) await openMonth(page, date);
  await expect(day(page, date)).not.toContainText(text);
});

Then("the calendar for {string} shows {string} on {string}", async ({ page }, month: string, text: string, date: string) => {
  await page.goto(`/calendar?m=${month}`);
  await expect(day(page, date)).toContainText(text);
});

Then("the calendar for {string} doesn't show {string} on {string}", async ({ page }, month: string, text: string, date: string) => {
  await page.goto(`/calendar?m=${month}`);
  await expect(day(page, date)).not.toContainText(text);
});

Then("the calendar shows {string} visits on {string} and {string}", async ({ page }, where: string, a: string, b: string) => {
  for (const date of [a, b]) {
    await openMonth(page, date);
    await expect(day(page, date)).toContainText(`${where} visit`);
  }
});
