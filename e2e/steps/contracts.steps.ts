import type { Page } from "@playwright/test";
import { expect, openJob, submit, Then, trySubmit, When } from "./fixtures";

async function fillPause(page: Page, from: string, to: string) {
  await page.locator("#p-from").fill(from);
  await page.locator("#p-to").fill(to);
  return page.getByRole("button", { name: "Pause", exact: true });
}

When("I pause the contract from {string} to {string}", async ({ page, world }, from: string, to: string) => {
  await openJob(page, world);
  await submit(page, await fillPause(page, from, to));
});

When("I try to pause the contract from {string} to {string}", async ({ page, world }, from: string, to: string) => {
  await openJob(page, world);
  await trySubmit(page, await fillPause(page, from, to));
});

When("I remove the pause", async ({ page, world }) => {
  await openJob(page, world);
  const pause = page.locator("li").filter({ has: page.locator('input[name="intent"][value="unpause"]') });
  await submit(page, pause.getByRole("button", { name: "Remove" }));
});

async function fillMove(page: Page, from: string, to: string) {
  await page.locator("#m-from").selectOption(from);
  await page.locator("#m-to").fill(to);
  return page.locator("form:has(#m-from)").getByRole("button", { name: "Move" });
}

When("I move the visit on {string} to {string}", async ({ page, world }, from: string, to: string) => {
  await openJob(page, world);
  await submit(page, await fillMove(page, from, to));
  await expect(page.locator("main")).toContainText("(moved)");
});

When("I try to move the visit on {string} to {string}", async ({ page, world }, from: string, to: string) => {
  await openJob(page, world);
  await trySubmit(page, await fillMove(page, from, to));
});

When("I put the visit on {string} back on its usual date", async ({ page, world }, from: string) => {
  await openJob(page, world);
  // A moved visit is a button that puts it back; its form carries the date it was moved from.
  const moved = page.locator(`form:has(input[type="hidden"][name="from"][value="${from}"])`);
  await submit(page, moved.getByRole("button"));
});

/** The button for a visit in the job's list of visits, which skips it or brings it back. */
const visitButton = (page: Page, date: string) =>
  page
    .locator('form:has(input[name="intent"][value="skip"])')
    .filter({ has: page.locator(`input[name="date"][value="${date}"]`) })
    .getByRole("button");

When("I skip the visit on {string}", async ({ page, world }, date: string) => {
  await openJob(page, world);
  await expect(visitButton(page, date)).toHaveAttribute("title", "Skip this visit");
  await submit(page, visitButton(page, date));
});

When("I bring back the visit on {string}", async ({ page, world }, date: string) => {
  await openJob(page, world);
  await expect(visitButton(page, date)).toHaveAttribute("title", "Restore this visit");
  await submit(page, visitButton(page, date));
});

/** The "Ready to invoice" line for a month or visit, as the job page words it. */
const readyLine = (page: Page, what: string) =>
  page.locator("li").filter({ hasText: what }).filter({ has: page.getByRole("button", { name: "Create draft", exact: true }) });

Then("{string} is ready to invoice for {string}", async ({ page, world }, what: string, amount: string) => {
  await openJob(page, world);
  await expect(readyLine(page, what)).toContainText(amount);
});

When("I draft the invoice for {string}", async ({ page, world }, what: string) => {
  await openJob(page, world);
  await submit(page, readyLine(page, what).getByRole("button", { name: "Create draft", exact: true }));
});

Then("{string} is no longer ready to invoice", async ({ page, world }, what: string) => {
  await openJob(page, world);
  await expect(readyLine(page, what)).toHaveCount(0);
});
