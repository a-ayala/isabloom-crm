import type { Page } from "@playwright/test";
import type { DataTable } from "playwright-bdd";
import { coupleId, expect, Given, here, openCouple, openPaper, papers, submit, Then, trySubmit, When } from "./fixtures";

Given("the studio book is empty", async ({ page }) => {
  await page.goto("/settings");
  await page.getByLabel("I understand this replaces every record").check();
  await submit(page, page.getByRole("button", { name: "Delete everything" }));
});

// New couples

/**
 * Files a new Couple's binder from the New couple page: in Enquiring, or in the folder given
 * under "File in". Fields are found by their labels; selects are picked by their option's text.
 */
async function addCouple(page: Page, fields: Record<string, string>) {
  await page.goto("/new");
  const form = page.locator("form").filter({ has: page.getByRole("button", { name: "File their binder" }) });
  for (const [label, value] of Object.entries(fields)) {
    const field = form.getByLabel(label, { exact: true });
    if (await field.evaluate((e) => e.tagName === "SELECT")) await field.selectOption({ label: value });
    else await field.fill(value);
  }
  await submit(page, form.getByRole("button", { name: "File their binder" }));
}

const remember = (page: Page, world: Record<string, unknown>, names: string | undefined) => Object.assign(world, { coupleUrl: here(page), names: names ?? null });

Given("an enquiry from {string}", async ({ page, world }, names: string) => {
  await addCouple(page, { "Their names": names });
  remember(page, world, names);
});

Given("an enquiry from {string} for {string} at {string}", async ({ page, world }, names: string, date: string, venue: string) => {
  await addCouple(page, { "Their names": names, "Wedding date": date, Venue: venue });
  remember(page, world, names);
});

When("I add an enquiry with:", async ({ page, world }, table: DataTable) => {
  const fields = Object.fromEntries(table.hashes().map((r) => [r["field"]!, r["value"]!]));
  await addCouple(page, fields);
  remember(page, world, fields["Their names"]);
});

Given("a couple for {string} on {string} at {string}", async ({ page, world }, names: string, date: string, venue: string) => {
  await addCouple(page, { "Their names": names, "Wedding date": date, Venue: venue, "File in": "Prospect" });
  remember(page, world, names);
});

When("I add a couple I already have:", async ({ page, world }, table: DataTable) => {
  const fields = Object.fromEntries(table.hashes().map((r) => [r["field"]!, r["value"]!]));
  await addCouple(page, fields);
  remember(page, world, fields["Their names"]);
});

When("I open the couple", async ({ page, world }) => openCouple(page, world));

When("I reload the page", async ({ page }) => {
  await page.reload();
});

Then("the page shows {string}", async ({ page }, text: string) => {
  await expect(page.locator("main")).toContainText(text);
});

Then("I'm told {string}", async ({ page }, message: string) => {
  await expect(page.getByRole("alert").filter({ hasText: message })).toBeVisible();
});

Then("the couple shows {string}", async ({ page, world }, text: string) => {
  await openCouple(page, world);
  await expect(page.locator("main")).toContainText(text);
});

// Folders

Then("the couple is filed in {string}", async ({ page, world }, folder: string) => {
  await openCouple(page, world);
  await expect(page.locator("[data-folder-name]")).toHaveText(folder);
});

/** Moves the Couple from their binder's "Filed in" menu, saying why when they go in Lost. */
async function moveCouple(page: Page, world: Parameters<typeof openCouple>[1], folder: string, reason?: string) {
  await openCouple(page, world);
  const menu = page.locator("[data-move]");
  await menu.locator("summary").click();
  await menu.locator("#folder").selectOption({ label: folder });
  if (reason) await menu.locator("#lost-reason").selectOption({ label: reason });
  await submit(page, menu.getByRole("button", { name: "Move" }));
}

When("I move the couple to {string}", async ({ page, world }, folder: string) => moveCouple(page, world, folder));

When("I move the couple to Lost because {string}", async ({ page, world }, reason: string) => moveCouple(page, world, "Lost", reason));

// The binder's contents

Then("the couple's {string} is {string}", async ({ page, world }, label: string, value: string) => {
  await openCouple(page, world);
  await expect(page.locator(`[data-stat="${label}"]`)).toContainText(value);
});

/** Fills labelled fields in a form and returns its button. */
async function fill(page: Page, form: string, button: string, table: DataTable) {
  const f = page.locator(form);
  for (const row of table.hashes()) await f.getByLabel(row["field"]!, { exact: true }).fill(row["value"]!);
  return f.getByRole("button", { name: button });
}

When("I save the couple details with:", async ({ page, world }, table: DataTable) => {
  await page.goto(`${world.coupleUrl}/details`);
  await submit(page, await fill(page, "[data-section=details]", "Save details", table));
});

// The day sheet

When("I save the day with:", async ({ page, world }, table: DataTable) => {
  await page.goto(`${world.coupleUrl}/day`);
  await submit(page, await fill(page, "[data-section=day]", "Save the day", table));
});

When("I try to save the day with:", async ({ page, world }, table: DataTable) => {
  await page.goto(`${world.coupleUrl}/day`);
  await trySubmit(page, await fill(page, "[data-section=day]", "Save the day", table));
});

Then("the day sheet's {string} says {string}", async ({ page, world }, field: string, value: string) => {
  await page.goto(`${world.coupleUrl}/day`);
  const el = page.locator("[data-section=day]").getByLabel(field, { exact: true });
  // Notes are rich text: the editor shows the text rather than holding a value.
  if (await el.evaluate((e) => (e as HTMLElement).isContentEditable)) await expect(el).toHaveText(value);
  else await expect(el).toHaveValue(value);
});

Then("the day sheet has {int} detail rows", async ({ page, world }, count: number) => {
  await page.goto(`${world.coupleUrl}/day`);
  await expect(page.locator('[data-section=day] input[name$="_label"]')).toHaveCount(count);
});

// Papers

Then("their binder holds a(n) {string}", async ({ page, world }, text: string) => {
  await openCouple(page, world);
  await expect(papers(page).filter({ hasText: text }).first()).toBeVisible();
});

Then("their binder doesn't hold {string}", async ({ page, world }, text: string) => {
  await openCouple(page, world);
  await expect(page.locator("main h1")).toBeVisible();
  await expect(papers(page).filter({ hasText: text })).toHaveCount(0);
});

Then("their binder has no papers", async ({ page, world }) => {
  await openCouple(page, world);
  await expect(page.locator("main h1")).toBeVisible();
  await expect(papers(page)).toHaveCount(0);
});

When("I open their enquiry", async ({ page, world }) => openPaper(page, world, "Enquiry"));

When("I add a link {string} called {string}", async ({ page, world }, url: string, title: string) => {
  await page.goto(`/links/new?couple=${coupleId(world)}`);
  await page.getByLabel("Address", { exact: true }).fill(url);
  await page.getByLabel("Call it (optional)", { exact: true }).fill(title);
  await submit(page, page.getByRole("button", { name: "Add link" }));
});

When("I try to add a link {string}", async ({ page, world }, url: string) => {
  await page.goto(`/links/new?couple=${coupleId(world)}`);
  await page.getByLabel("Address", { exact: true }).fill(url);
  await trySubmit(page, page.getByRole("button", { name: "Add link" }));
});

When("I open the link {string}", async ({ page, world }, title: string) => openPaper(page, world, "Link", title));

When("I remove the link", async ({ page }) => {
  await submit(page, page.getByRole("button", { name: "Remove this link" }));
});

// The venue list

Then("a new enquiry offers {string} as a venue", async ({ page }, venue: string) => {
  await page.goto("/new");
  await expect(page.locator(`#n-venue-venues option[value="${venue}"]`)).toHaveCount(1);
});

Then("a new enquiry offers {int} venue(s)", async ({ page }, count: number) => {
  await page.goto("/new");
  await expect(page.locator("#n-venue-venues option")).toHaveCount(count);
});
