import type { DataTable } from "playwright-bdd";
import { expect, openWedding, panel, submit, Then, trySubmit, When } from "./fixtures";

/** Selects are chosen by their label; other fields are typed. */
const SELECTS = ["What for", "How"];

When("I add a meeting:", async ({ page, world }, table: DataTable) => {
  await openWedding(page, world);
  const meetings = panel(page, "Meetings");
  await meetings.getByText("Add a meeting", { exact: true }).click();
  const form = meetings.locator("form").filter({ has: page.getByRole("button", { name: "Add meeting" }) });
  for (const row of table.hashes()) {
    const field = form.getByLabel(row["field"]!, { exact: true });
    if (SELECTS.includes(row["field"]!)) await field.selectOption({ label: row["value"]! });
    else await field.fill(row["value"]!);
  }
  await submit(page, form.getByRole("button", { name: "Add meeting" }));
});

When("I try to add a meeting with no date", async ({ page, world }) => {
  await openWedding(page, world);
  const meetings = panel(page, "Meetings");
  await meetings.getByText("Add a meeting", { exact: true }).click();
  const form = meetings.locator("form").filter({ has: page.getByRole("button", { name: "Add meeting" }) });
  await form.getByLabel("Date", { exact: true }).evaluate((el) => el.removeAttribute("required"));
  await form.getByLabel("Date", { exact: true }).fill("");
  await trySubmit(page, form.getByRole("button", { name: "Add meeting" }));
});

/** The row of a Meeting, found by its purpose. */
const meetingRow = (page: import("@playwright/test").Page, purpose: string) => page.locator(`[data-meeting="${purpose}"]`);

Then("the wedding's meetings are:", async ({ page, world }, table: DataTable) => {
  await openWedding(page, world);
  const rows = page.locator("[data-meeting]");
  await expect(rows).toHaveCount(table.hashes().length);
  for (const [i, row] of table.hashes().entries()) {
    await expect(rows.nth(i)).toContainText(row["meeting"]!);
    await expect(rows.nth(i)).toContainText(row["when"]!);
  }
});

Then("the next meeting offered is {string}", async ({ page, world }, purpose: string) => {
  await openWedding(page, world);
  await expect(page.locator("#m-purpose option:checked")).toHaveText(purpose);
});

When("I change the {string} notes to {string}", async ({ page, world }, purpose: string, notes: string) => {
  await openWedding(page, world);
  const row = meetingRow(page, purpose);
  await row.getByText("Edit", { exact: true }).click();
  await row.getByLabel("Notes", { exact: true }).fill(notes);
  await submit(page, row.getByRole("button", { name: "Save meeting" }));
});

When("I remove the {string}", async ({ page, world }, purpose: string) => {
  await openWedding(page, world);
  await submit(page, meetingRow(page, purpose).getByRole("button", { name: "Remove" }));
});

Then("the wedding has no meetings", async ({ page, world }) => {
  await openWedding(page, world);
  await expect(page.locator("[data-meeting]")).toHaveCount(0);
});
