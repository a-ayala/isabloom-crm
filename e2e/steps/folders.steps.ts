import { expect, openWedding, submit, Then, When } from "./fixtures";

/** A Client's folder in the open Folder, by its title. */
const filed = (page: import("@playwright/test").Page, title: string) => page.locator("[data-section=folder] [data-client]").filter({ hasText: title });

When("I open the {string} folder", async ({ page }, folder: string) => {
  await page.goto("/");
  await page.locator("[data-section=folders] [data-folder]").filter({ hasText: folder }).click();
  await expect(page.getByRole("heading", { level: 1, name: folder })).toBeVisible();
});

Then("the folder holds {string}", async ({ page }, title: string) => {
  await expect(filed(page, title)).toBeVisible();
});

When("I move {string} to {string}", async ({ page }, title: string, folder: string) => {
  const client = filed(page, title);
  await client.getByRole("button", { name: `Move ${title}` }).or(client.locator("summary")).first().click();
  await submit(page, client.locator("[data-move-to]").filter({ hasText: folder }));
});

When("I drag {string} onto the {string} tab", async ({ page }, title: string, folder: string) => {
  const tab = page.getByRole("navigation", { name: "Folders" }).getByRole("link", { name: new RegExp(`^${folder}\\b`) });
  const posted = page.waitForResponse((r) => r.request().method() === "POST");
  await filed(page, title).locator("a").first().dragTo(tab);
  await posted;
  await page.waitForLoadState();
});

/** The Papers in the open Wedding's folder. */
const papers = (page: import("@playwright/test").Page) => page.locator("[data-section=papers] [data-paper]");

Then("its folder holds a {string}", async ({ page, world }, text: string) => {
  await openWedding(page, world);
  await expect(papers(page).filter({ hasText: text }).first()).toBeVisible();
});

Then("its folder doesn't hold {string}", async ({ page, world }, text: string) => {
  await openWedding(page, world);
  await expect(page.locator("main h1")).toBeVisible();
  await expect(papers(page).filter({ hasText: text })).toHaveCount(0);
});

// Notes

When("I start a new note", async ({ page, world }) => {
  await openWedding(page, world);
  await page.locator("[data-new-paper] summary").click();
  await submit(page, page.locator("[data-new-paper]").getByRole("button", { name: /^Note/ }));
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
  await openWedding(page, world);
  await papers(page).filter({ hasText: title }).getByRole("link").click();
  await expect(page.locator("[data-note]")).toBeVisible();
});

When("I delete the note", async ({ page }) => {
  await submit(page, page.getByRole("button", { name: "Delete this note" }));
});
