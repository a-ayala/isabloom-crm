import { expect, openWedding, submit, Then, trySubmit, When } from "./fixtures";

When("I archive the wedding", async ({ page, world }) => {
  await openWedding(page, world);
  await submit(page, page.getByRole("button", { name: "Archive wedding" }));
});

When("I try to archive the wedding", async ({ page, world }) => {
  await openWedding(page, world);
  await trySubmit(page, page.getByRole("button", { name: "Archive wedding" }));
});

When("I archive the client", async ({ page, world }) => {
  await page.goto("/clients");
  await page.getByRole("link", { name: world.clientName! }).click();
  await submit(page, page.getByRole("button", { name: "Archive client" }));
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

Then("the clients list includes {string}", async ({ page }, name: string) => {
  await page.goto("/clients");
  await expect(page.locator("main")).toContainText(name);
});

Then("the clients list doesn't include {string}", async ({ page }, name: string) => {
  await page.goto("/clients");
  await expect(page.locator("main")).not.toContainText(name);
});

When("I open the archive from the menu", async ({ page }) => {
  await page.goto("/settings");
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Archive" }).click();
  await page.waitForURL(/\/archive$/);
});
