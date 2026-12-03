import type { Page } from "@playwright/test";
import type { DataTable } from "playwright-bdd";
import { coupleId, expect, openCouple, submit, Then, trySubmit, When } from "./fixtures";

/** Selects are chosen by their label; other fields are typed. */
const SELECTS = ["What for", "How"];

/** The new meeting form, opened from the binder's contents. */
async function newMeeting(page: Page, world: Parameters<typeof coupleId>[0]) {
  await page.goto(`/meetings/new?couple=${coupleId(world)}`);
  return page.locator("[data-section=new-meeting]");
}

When("I add a meeting:", async ({ page, world }, table: DataTable) => {
  const form = await newMeeting(page, world);
  for (const row of table.hashes()) {
    const field = form.getByLabel(row["field"]!, { exact: true });
    if (SELECTS.includes(row["field"]!)) await field.selectOption({ label: row["value"]! });
    else await field.fill(row["value"]!);
  }
  await submit(page, form.getByRole("button", { name: "Add meeting" }));
});

When("I try to add a meeting with no date", async ({ page, world }) => {
  const form = await newMeeting(page, world);
  await form.getByLabel("Date", { exact: true }).evaluate((el) => el.removeAttribute("required"));
  await form.getByLabel("Date", { exact: true }).fill("");
  await trySubmit(page, form.getByRole("button", { name: "Add meeting" }));
});

/** A Meeting in the binder's contents, found by its purpose. */
const meetingRow = (page: Page, purpose: string) => page.locator(`[data-section=contents] [data-meeting="${purpose}"]`);

/** Opens a Meeting from the binder's contents. */
async function openMeeting(page: Page, world: Parameters<typeof openCouple>[1], purpose: string) {
  await openCouple(page, world);
  await meetingRow(page, purpose).getByRole("link").click();
  await page.waitForURL(/\/meetings\//);
}

Then("the couple's meetings are:", async ({ page, world }, table: DataTable) => {
  await openCouple(page, world);
  const rows = page.locator("[data-section=contents] [data-meeting]");
  await expect(rows).toHaveCount(table.hashes().length);
  for (const [i, row] of table.hashes().entries()) {
    await expect(rows.nth(i)).toContainText(row["meeting"]!);
    await expect(rows.nth(i)).toContainText(row["when"]!);
    await expect(rows.nth(i)).toContainText(row["how"]!);
  }
});

Then("the next meeting offered is {string}", async ({ page, world }, purpose: string) => {
  await newMeeting(page, world);
  await expect(page.locator("#m-purpose option:checked")).toHaveText(purpose);
});

When("I change the {string} notes to {string}", async ({ page, world }, purpose: string, notes: string) => {
  await openMeeting(page, world, purpose);
  const change = page.locator("details").filter({ hasText: "Change this meeting" });
  if (!(await change.evaluate((d) => (d as HTMLDetailsElement).open))) await change.locator("summary").click();
  await change.getByLabel("Notes", { exact: true }).fill(notes);
  await submit(page, change.getByRole("button", { name: "Save meeting" }));
});

Then("the {string} meeting shows {string}", async ({ page, world }, purpose: string, text: string) => {
  await openMeeting(page, world, purpose);
  await expect(page.locator(`[data-meeting="${purpose}"]`)).toContainText(text);
});

When("I remove the {string}", async ({ page, world }, purpose: string) => {
  await openMeeting(page, world, purpose);
  await submit(page, page.getByRole("button", { name: "Remove this meeting" }));
});

Then("the couple has no meetings", async ({ page, world }) => {
  await openCouple(page, world);
  await expect(page.locator("[data-section=contents]")).toContainText("None yet.");
  await expect(page.locator("[data-meeting]")).toHaveCount(0);
});
