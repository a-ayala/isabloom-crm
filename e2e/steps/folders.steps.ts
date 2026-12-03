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

Then("its folder holds a {string}", async ({ page, world }, kind: string) => {
  await openWedding(page, world);
  await expect(page.locator("[data-section=documents] [data-document]").filter({ hasText: kind }).first()).toBeVisible();
});
