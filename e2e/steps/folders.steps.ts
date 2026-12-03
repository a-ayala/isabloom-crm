import { expect, openCouple, entries, submit, Then, When } from "./fixtures";

/** A Couple's binder in the open Folder, by their names. */
const filed = (page: import("@playwright/test").Page, names: string) => page.locator("[data-section=folder] [data-binder]").filter({ hasText: names });

When("I open the {string} folder", async ({ page }, folder: string) => {
  await page.goto("/");
  await page.locator("[data-section=folders] [data-folder]").filter({ hasText: folder }).click();
  await expect(page.getByRole("heading", { level: 1, name: folder })).toBeVisible();
});

Then("the folder holds {string}", async ({ page }, title: string) => {
  await expect(filed(page, title)).toBeVisible();
});

When("I move {string} to {string}", async ({ page }, title: string, folder: string) => {
  const binder = filed(page, title);
  await binder.getByRole("button", { name: `Move ${title}` }).or(binder.locator("summary")).first().click();
  await submit(page, binder.locator("[data-move-to]").filter({ hasText: folder }));
});

When("I drag {string} onto the {string} tab", async ({ page }, title: string, folder: string) => {
  const tab = page.getByRole("navigation", { name: "Folders" }).getByRole("link", { name: new RegExp(`^${folder}\\b`) });
  const posted = page.waitForResponse((r) => r.request().method() === "POST");
  await filed(page, title).locator("a").first().dragTo(tab);
  await posted;
  await page.waitForLoadState();
});

// Notes

When("I start a new note", async ({ page, world }) => {
  await openCouple(page, world);
  await page.locator("[data-new-entry] summary").click();
  await submit(page, page.locator("[data-new-entry]").getByRole("button", { name: /^Note/ }));
});

When("I write the note {string} with {string}", async ({ page }, title: string, body: string) => {
  const note = page.locator("[data-note]");
  await note.getByLabel("Title", { exact: true }).fill(title);
  await note.getByLabel("Note", { exact: true }).fill(body);
  await submit(page, note.getByRole("button", { name: "Save note" }));
});

Then("the note is called {string}", async ({ page }, title: string) => {
  await expect(page.getByRole("navigation", { name: "Where you are" })).toContainText(title);
});

When("I open the note {string}", async ({ page, world }, title: string) => {
  await openCouple(page, world);
  await entries(page).filter({ hasText: title }).getByRole("link").click();
  await expect(page.locator("[data-note]")).toBeVisible();
});

When("I delete the note", async ({ page }) => {
  await submit(page, page.getByRole("button", { name: "Delete this note" }));
});
