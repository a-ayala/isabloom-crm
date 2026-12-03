import { expect, submit, Then, trySubmit, When } from "./fixtures";

When("I archive the couple", async ({ page, world }) => {
  await page.goto(`${world.coupleUrl}/details`);
  await submit(page, page.getByRole("button", { name: "Archive couple" }));
});

When("I try to archive the couple", async ({ page, world }) => {
  await page.goto(`${world.coupleUrl}/details`);
  await trySubmit(page, page.getByRole("button", { name: "Archive couple" }));
});

const archivedRow = (page: import("@playwright/test").Page, name: string) =>
  page.locator("[data-archived] li").filter({ hasText: name });

Then("the archive lists {string}", async ({ page }, name: string) => {
  await page.goto("/archive");
  await expect(archivedRow(page, name)).toBeVisible();
});

When("I restore {string} from the archive", async ({ page }, name: string) => {
  await page.goto("/archive");
  await submit(page, archivedRow(page, name).getByRole("button", { name: "Restore" }));
});

Then("the {string} folder on the Studio holds {string}", async ({ page }, folder: string, names: string) => {
  await page.goto(`/folders/${folder.toLowerCase()}`);
  await expect(page.locator("[data-section=folder]")).toContainText(names);
});

Then("the {string} folder on the Studio doesn't hold {string}", async ({ page }, folder: string, names: string) => {
  await page.goto(`/folders/${folder.toLowerCase()}`);
  await expect(page.locator("main h1")).toBeVisible();
  await expect(page.locator("main")).not.toContainText(names);
});

When("I open the archive from the menu", async ({ page }) => {
  await page.goto("/settings");
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Archive" }).click();
  await page.waitForURL(/\/archive$/);
});
