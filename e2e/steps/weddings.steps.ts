import type { Page } from "@playwright/test";
import type { DataTable } from "playwright-bdd";
import { expect, Given, here, openEnquiry, openWedding, panel, submit, Then, trySubmit, When } from "./fixtures";

Given("the studio book is empty", async ({ page }) => {
  await page.goto("/settings");
  await page.getByLabel("I understand this replaces every record").check();
  await submit(page, page.getByRole("button", { name: "Delete everything" }));
});

// Enquiries

/** Fills the Enquiry form on the Enquiries page and adds it. */
async function addEnquiry(page: Page, fields: Record<string, string>) {
  await page.goto("/enquiries");
  const form = panel(page, "Add an enquiry");
  for (const [label, value] of Object.entries(fields)) {
    const field = form.getByLabel(label, { exact: true });
    if (label === "Came from") await field.selectOption({ label: value });
    else await field.fill(value);
  }
  await submit(page, form.getByRole("button", { name: "Add enquiry" }));
}

Given("an enquiry from {string}", async ({ page, world }, name: string) => {
  await addEnquiry(page, { Name: name });
  Object.assign(world, { enquiryUrl: here(page), clientName: name });
});

Given("an enquiry from {string} for {string} at {string}", async ({ page, world }, name: string, date: string, venue: string) => {
  await addEnquiry(page, { Name: name, "Wedding date": date, Venue: venue });
  Object.assign(world, { enquiryUrl: here(page), clientName: name });
});

When("I add an enquiry with:", async ({ page, world }, table: DataTable) => {
  const fields = Object.fromEntries(table.hashes().map((r) => [r["field"]!, r["value"]!]));
  await addEnquiry(page, fields);
  Object.assign(world, { enquiryUrl: here(page), clientName: fields["Name"] ?? null });
});

When("I convert the enquiry to a wedding", async ({ page, world }) => {
  await openEnquiry(page, world);
  await submit(page, page.getByRole("button", { name: "Convert to wedding" }));
  Object.assign(world, { weddingUrl: here(page) });
});

When("I close the enquiry because {string}", async ({ page, world }, reason: string) => {
  await openEnquiry(page, world);
  await page.locator("#close-reason").selectOption({ label: reason });
  await submit(page, page.getByRole("button", { name: "Close enquiry" }));
});

When("I reopen the enquiry", async ({ page, world }) => {
  await openEnquiry(page, world);
  await submit(page, page.getByRole("button", { name: "Reopen" }));
});

Then("the enquiry says {string}", async ({ page, world }, text: string) => {
  await openEnquiry(page, world);
  await expect(page.locator("[data-enquiry-state]")).toContainText(text);
});

Then("the enquiry can't be converted", async ({ page, world }) => {
  await openEnquiry(page, world);
  await expect(page.getByRole("button", { name: "Convert to wedding" })).toHaveCount(0);
});

/** Opens the Enquiries page on one view, waiting until the view is the one shown. */
async function enquiryList(page: Page, view: string) {
  await page.goto("/enquiries");
  const link = page.getByRole("navigation", { name: "Enquiry views" }).getByRole("link", { name: new RegExp(`^${view}\\b`) });
  await link.click();
  await expect(link).toHaveAttribute("aria-current", "page");
}

Then("the {string} enquiries include {string}", async ({ page }, view: string, name: string) => {
  await enquiryList(page, view);
  await expect(page.locator("main ul")).toContainText(name);
});

Then("the {string} enquiries don't include {string}", async ({ page }, view: string, name: string) => {
  await enquiryList(page, view);
  await expect(page.locator("main")).not.toContainText(name);
});

// Weddings

Given(
  "a wedding for {string} on {string} at {string}",
  async ({ page, world }, name: string, date: string, venue: string) => {
    await addEnquiry(page, { Name: name, "Wedding date": date, Venue: venue });
    Object.assign(world, { enquiryUrl: here(page), clientName: name, title: `${name} wedding` });
    await submit(page, page.getByRole("button", { name: "Convert to wedding" }));
    Object.assign(world, { weddingUrl: here(page) });
  },
);

When("I add a wedding I already have:", async ({ page, world }, table: DataTable) => {
  await page.goto("/weddings");
  const form = panel(page, "Add a wedding");
  const fields = Object.fromEntries(table.hashes().map((r) => [r["field"]!, r["value"]!]));
  for (const [label, value] of Object.entries(fields)) {
    const field = form.getByLabel(label, { exact: true });
    if (label === "Stage reached") await field.selectOption({ label: value });
    else await field.fill(value);
  }
  await submit(page, form.getByRole("button", { name: "Add wedding" }));
  Object.assign(world, { weddingUrl: here(page), clientName: fields["Couple"] ?? null });
});

When("I open the wedding", async ({ page, world }) => openWedding(page, world));

When("I reload the page", async ({ page }) => {
  await page.reload();
});

Then("the page shows {string}", async ({ page }, text: string) => {
  await expect(page.locator("main")).toContainText(text);
});

Then("I'm told {string}", async ({ page }, message: string) => {
  await expect(page.getByRole("alert").filter({ hasText: message })).toBeVisible();
});

Then("the wedding is at the {string} stage", async ({ page, world }, stage: string) => {
  await openWedding(page, world);
  await expect(page.locator("#stage option:checked")).toHaveText(stage);
});

Then("the wedding shows {string}", async ({ page, world }, text: string) => {
  await openWedding(page, world);
  await expect(page.locator("main")).toContainText(text);
});

When("I move the wedding to {string}", async ({ page, world }, stage: string) => {
  await openWedding(page, world);
  await page.locator("#stage").selectOption({ label: stage });
  await submit(page, page.locator("form:has(#stage)").getByRole("button", { name: "Move" }));
});

When("I mark the wedding lost because {string}", async ({ page, world }, reason: string) => {
  await openWedding(page, world);
  await page.locator("#lose-reason").selectOption({ label: reason });
  await submit(page, page.getByRole("button", { name: "Mark lost" }));
});

Then("I can't mark the wedding lost", async ({ page, world }) => {
  await openWedding(page, world);
  await expect(page.getByRole("button", { name: "Mark lost" })).toHaveCount(0);
  // The page offers no button, and the app refuses the post as well.
  const origin = new URL(page.url()).origin;
  const weddingId = world.weddingUrl!.split("/").at(-1)!;
  const res = await page.request.post(`${world.weddingUrl!}?_action=weddings.lose`, { form: { weddingId }, headers: { origin } });
  expect(new URL(res.url()).searchParams.get("error"), "the app should refuse to mark it lost").toBe("A finished wedding can't be lost.");
});

When("I reopen the wedding", async ({ page, world }) => {
  await openWedding(page, world);
  await submit(page, page.getByRole("button", { name: "Reopen" }));
});

/** The "Move to …?" prompt shown after a key action. */
const prompt = (page: Page) => page.getByRole("region", { name: "Move this wedding on?" });

Then("I'm asked {string}", async ({ page }, question: string) => {
  await expect(prompt(page)).toContainText(question);
});

Then("I'm not asked to move the wedding on", async ({ page }) => {
  await expect(page.locator("main h1")).toBeVisible();
  await expect(prompt(page)).toHaveCount(0);
});

When("I answer {string}", async ({ page }, answer: string) => {
  await submit(page, prompt(page).getByRole("button", { name: answer }));
});

/** Opens the Weddings list on one filter, waiting until the filter is the one shown. */
async function weddingList(page: Page, filter: string) {
  await page.goto("/weddings");
  const link = page.getByRole("navigation", { name: "Wedding filters" }).getByRole("link", { name: filter, exact: true });
  await link.click();
  await expect(link).toHaveAttribute("aria-current", "page");
}

Then("the weddings filtered by {string} include {string}", async ({ page }, filter: string, name: string) => {
  await weddingList(page, filter);
  await expect(page.locator("main ul")).toContainText(name);
});

Then("the weddings filtered by {string} don't include {string}", async ({ page }, filter: string, name: string) => {
  await weddingList(page, filter);
  await expect(page.locator("main")).not.toContainText(name);
});

Then("the wedding's {string} is {string}", async ({ page, world }, label: string, value: string) => {
  await openWedding(page, world);
  await expect(page.locator(`[data-stat="${label}"]`)).toContainText(value);
});

/** Fills labelled fields in one of the Wedding's panels and saves it with its button. */
async function savePanel(page: Page, title: string, button: string, table: DataTable) {
  const p = panel(page, title);
  for (const row of table.hashes()) await p.getByLabel(row["field"]!, { exact: true }).fill(row["value"]!);
  return p.getByRole("button", { name: button });
}

When("I save the wedding details with:", async ({ page, world }, table: DataTable) => {
  await openWedding(page, world);
  await submit(page, await savePanel(page, "Details", "Save details", table));
});

When("I save the day with:", async ({ page, world }, table: DataTable) => {
  await openWedding(page, world);
  await submit(page, await savePanel(page, "The day", "Save the day", table));
});

When("I try to save the day with:", async ({ page, world }, table: DataTable) => {
  await openWedding(page, world);
  await trySubmit(page, await savePanel(page, "The day", "Save the day", table));
});

Then("the wedding's {string} field says {string}", async ({ page, world }, field: string, value: string) => {
  await openWedding(page, world);
  const el = page.locator('[data-section="details"], [data-section="day"]').getByLabel(field, { exact: true });
  // Notes are rich text: the editor shows the text rather than holding a value.
  if (await el.evaluate((e) => (e as HTMLElement).isContentEditable)) await expect(el).toHaveText(value);
  else await expect(el).toHaveValue(value);
});

Then("the wedding's day has {int} detail rows", async ({ page, world }, count: number) => {
  await openWedding(page, world);
  await expect(panel(page, "The day").locator('input[name$="_label"]')).toHaveCount(count);
});

Then("a new enquiry offers {string} as a venue", async ({ page }, venue: string) => {
  await page.goto("/enquiries");
  await expect(page.locator(`#e-venue-venues option[value="${venue}"]`)).toHaveCount(1);
});

Then("a new enquiry offers {int} venue(s)", async ({ page }, count: number) => {
  await page.goto("/enquiries");
  await expect(page.locator("#e-venue-venues option")).toHaveCount(count);
});
