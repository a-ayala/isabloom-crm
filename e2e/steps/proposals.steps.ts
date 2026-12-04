import type { DataTable } from "playwright-bdd";
import type { Locator, Page } from "@playwright/test";
import { expect, Given, openCouple, openEntry, submit, Then, When } from "./fixtures";

/** The autosave line once the server has saved ("All changes saved.", or "Saved. Accepted: …"), not "Unsaved changes…". */
const SAVED = /^(all changes saved|saved)\b/i;

Given("the couple's proposal is started", async ({ page, world }) => {
  await openCouple(page, world);
  await page.locator("[data-new-entry] summary").click();
  await submit(page, page.locator("[data-new-entry]").getByRole("button", { name: /^Proposal/ }));
});

When("I open the proposal", async ({ page, world }) => openEntry(page, world, "Proposal"));

/** An empty section to fill: the first one with no title, or a new one. */
async function blankSection(page: Page): Promise<Locator> {
  const sections = page.locator("[data-section]");
  const count = await sections.count();
  for (let i = 0; i < count; i++) {
    const s = sections.nth(i);
    if (!(await s.locator('input[name$="_title"]').inputValue())) return s;
  }
  await page.getByRole("button", { name: "+ Add a section" }).click();
  return sections.nth(count);
}

/** The section with this title, matched by what is typed, which may not be saved yet. */
async function sectionTitled(page: Page, title: string): Promise<Locator> {
  const sections = page.locator("[data-section]");
  for (let i = 0; i < (await sections.count()); i++) {
    if ((await sections.nth(i).locator('input[name$="_title"]').inputValue()) === title) return sections.nth(i);
  }
  throw new Error(`No section "${title}".`);
}

When("I add a section {string} with options:", async ({ page }, title: string, table: DataTable) => {
  const section = await blankSection(page);
  await section.locator('input[name$="_title"]').fill(title);
  const rows = table.hashes();
  for (let j = 0; j < rows.length; j++) {
    if (j > 0) await section.getByRole("button", { name: "+ Add an option" }).click();
    const row = section.locator("[data-option]").nth(j);
    await row.locator('input[name$="_price"]').fill(rows[j]!["price"]!);
    await row.locator('input[name$="_desc"]').fill(rows[j]!["description"] ?? "");
  }
});

When("I add a section {string} priced per unit at {int} for {string} each", async ({ page }, title: string, quantity: number, each: string) => {
  const section = await blankSection(page);
  await section.locator('input[name$="_title"]').fill(title);
  const row = section.locator("[data-option]").first();
  await row.getByLabel("Priced").selectOption("unit");
  await row.getByLabel("Quantity").fill(String(quantity));
  await row.getByLabel("Price each (£)").fill(each);
});

When("I add a section {string} described as {string}", async ({ page }, title: string, description: string) => {
  const section = await blankSection(page);
  await section.locator('input[name$="_title"]').fill(title);
  await section.getByLabel("Description", { exact: true }).fill(description);
});

When("I add a fee {string} of {string}", async ({ page }, label: string, amount: string) => {
  const rows = page.locator("[data-fee]");
  let count = await rows.count();
  for (let i = 0; i < count; i++) {
    if (!(await rows.nth(i).locator('input[name$="_label"]').inputValue())) {
      await rows.nth(i).locator('input[name$="_label"]').fill(label);
      await rows.nth(i).locator('input[name$="_price"]').fill(amount);
      return;
    }
  }
  await page.getByRole("button", { name: "+ Add a fee" }).click();
  await expect(rows).toHaveCount(++count);
  await rows.last().locator('input[name$="_label"]').fill(label);
  await rows.last().locator('input[name$="_price"]').fill(amount);
});

When("I choose {string} for {string}", async ({ page }, description: string, title: string) => {
  // Titles typed in this visit aren't in the value attribute, so match by the input's value.
  const sections = page.locator("[data-section]");
  for (let i = 0; i < (await sections.count()); i++) {
    const s = sections.nth(i);
    if ((await s.locator('input[name$="_title"]').inputValue()) !== title) continue;
    const rows = s.locator("[data-option]");
    for (let j = 0; j < (await rows.count()); j++) {
      if ((await rows.nth(j).locator('input[name$="_desc"]').inputValue()) === description) {
        await rows.nth(j).locator('input[type="radio"]').check();
        return;
      }
    }
  }
  throw new Error(`No option "${description}" in "${title}".`);
});

When("I remove the section {string}", async ({ page }, title: string) => {
  const section = await sectionTitled(page, title);
  await section.getByRole("button", { name: "Remove section" }).click();
});

Then("the proposal doesn't show the section {string}", async ({ page }, title: string) => {
  await expect(page.getByRole("heading", { name: title, exact: true })).toBeHidden();
});

Then("the proposal is saved", async ({ page }) => {
  await expect(page.locator("#save-state")).toHaveText(SAVED, { timeout: 10_000 });
});

When("I set the deposit to {string} percent", async ({ page }, pct: string) => {
  await page.locator("#depositPercent").fill(pct);
});

Then("the proposal total is {string}", async ({ page }, total: string) => {
  await expect(page.locator('[data-total="total"]')).toHaveText(total, { timeout: 10_000 });
  await expect(page.locator("#save-state")).not.toContainText(/Saving|Unsaved/, { timeout: 10_000 });
});

Then("the suggested deposit is {string}", async ({ page }, deposit: string) => {
  await expect(page.locator('[data-total="deposit"]')).toHaveText(deposit, { timeout: 10_000 });
});

Then("the proposal says {string}", async ({ page }, text: string) => {
  await expect(page.locator("main")).toContainText(text, { timeout: 10_000 });
});

Then("the proposal says it is not saved because {string}", async ({ page }, reason: string) => {
  await expect(page.locator("#save-state")).toHaveText(`Not saved yet: ${reason}`, { timeout: 10_000 });
});

Then("{string} shows {string}", async ({ page }, title: string, price: string) => {
  const section = await sectionTitled(page, title);
  await expect(section.locator("xpath=ancestor::section[1]").locator("[data-price]")).toHaveText(price, { timeout: 10_000 });
});

Then(
  "the proposal headline shows {string}, {string} and {string}",
  async ({ page }, names: string, date: string, venue: string) => {
    await expect(page.locator("#names")).toHaveValue(names);
    await expect(page.locator("#date")).toHaveValue(date);
    await expect(page.locator("#venue")).toHaveValue(venue);
  },
);

Then("the couple offers to open its proposal, not start another", async ({ page }) => {
  await page.locator("[data-new-entry] summary").click();
  await expect(page.locator("[data-new-entry]").getByRole("link", { name: /^Proposal/ })).toBeVisible();
  await expect(page.locator("[data-new-entry]").getByRole("button", { name: /^Proposal/ })).toHaveCount(0);
});

const palette = (page: Page) => page.locator("[data-palette]");

Then("the proposal's palette has no colours yet", async ({ page }) => {
  await expect(palette(page).locator('input[type="color"]')).toHaveCount(0);
});

When("I add the colours {string} and {string} to the palette", async ({ page }, first: string, second: string) => {
  for (const colour of [first, second]) {
    await page.getByRole("button", { name: "Add a colour" }).click();
    await palette(page).locator('input[type="color"]').last().fill(colour);
  }
});

When("I describe the palette as {string}", async ({ page }, words: string) => {
  await page.getByLabel("In words", { exact: true }).fill(words);
});

Then("the palette's colours are {string} and {string}", async ({ page }, first: string, second: string) => {
  const colours = palette(page).locator('input[type="color"]');
  await expect(colours).toHaveCount(2);
  await expect(colours.nth(0)).toHaveValue(first);
  await expect(colours.nth(1)).toHaveValue(second);
});

Then("the palette is described as {string}", async ({ page }, words: string) => {
  await expect(page.locator("#palette-panel")).toContainText(words);
});

When("I take {string} out of the palette", async ({ page }, colour: string) => {
  const swatches = palette(page).locator("[data-swatch]");
  for (let i = 0; i < (await swatches.count()); i++) {
    if ((await swatches.nth(i).locator("input").inputValue()) === colour) {
      await swatches.nth(i).getByRole("button", { name: "Take this colour out" }).click();
      return;
    }
  }
  throw new Error(`No colour ${colour} in the palette.`);
});

Then("the proposal in their binder shows {int} palette colour(s)", async ({ page }, count: number) => {
  await expect(page.locator("[data-palette-swatches] > span")).toHaveCount(count);
});

When("I say the proposal is made in Canva at {string} for {string}", async ({ page }, url: string, price: string) => {
  await page.getByText("In Canva", { exact: true }).click();
  await page.getByLabel("Design link").fill(url);
  await page.getByLabel("Canva price").fill(price);
});

When("I say the proposal is made here in the editor", async ({ page }) => {
  await page.getByText("Here, in the editor", { exact: true }).click();
});

Then("the canva proposal is saved", async ({ page }) => {
  await expect(page.locator("#canva-save-state")).toHaveText(SAVED, { timeout: 10_000 });
});

Then("the proposal links to its Canva design", async ({ page }) => {
  await expect(page.locator("[data-canva-link]")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Totals" })).toBeHidden();
});

When("I open the Proposals page", async ({ page }) => {
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Proposals" }).click();
  await page.waitForURL("**/proposals");
});

Then("it lists {string} at {string} with {string}", async ({ page }, names: string, value: string, pdf: string) => {
  const row = page.locator(`[data-proposal="${names}"]`);
  await expect(row).toContainText(value);
  await expect(row).toContainText(pdf);
});
