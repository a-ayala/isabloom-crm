import path from "node:path";
import type { Page } from "@playwright/test";
import { expect, submit, Then, When } from "./fixtures";

const fixture = (name: string) => path.join("e2e", "fixtures", name);
const photo = (page: Page, name: string) => page.locator(`[data-photo="${name}"]`);

When("I add the photos {string} and {string} to the gallery", async ({ page }, one: string, two: string) => {
  await page.goto("/gallery");
  await page.getByLabel("Photos").setInputFiles([fixture(one), fixture(two)]);
  await submit(page, page.getByRole("button", { name: "Add photos" }));
});

Then("the gallery shows the photos {string} and {string}", async ({ page }, one: string, two: string) => {
  await expect(page.locator("[data-photo]")).toHaveCount(2);
  // Each photo's file is served back from storage.
  for (const name of [one, two]) await expect.poll(() => photo(page, name).locator("img").evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth)).toBeGreaterThan(0);
});

When("I name the photo {string} {string} with the tags {string}", async ({ page }, was: string, name: string, tags: string) => {
  const card = photo(page, was);
  await card.getByLabel("Name").fill(name);
  await card.getByLabel("Tags").fill(tags);
  await submit(page, card.getByRole("button", { name: "Save" }));
});

When("I tag the photo {string} {string}", async ({ page }, name: string, tags: string) => {
  const card = photo(page, name);
  await card.getByLabel("Tags").fill(tags);
  await submit(page, card.getByRole("button", { name: "Save" }));
});

When("I pick the tag {string}", async ({ page }, tag: string) => {
  await page.getByRole("link", { name: new RegExp(`^${tag} \\d+$`) }).click();
});

When("I look in the gallery for {string}", async ({ page }, words: string) => {
  await page.goto("/gallery");
  await page.getByLabel("Find").fill(words);
  await page.getByLabel("Find").press("Enter");
  await page.waitForURL(/q=/);
});

Then("the gallery shows only the photo {string}", async ({ page }, name: string) => {
  await expect(page.locator("[data-photo]")).toHaveCount(1);
  await expect(photo(page, name)).toBeVisible();
});

When("I take the photo {string} out of the gallery", async ({ page }, name: string) => {
  await submit(page, photo(page, name).getByRole("button", { name: "Remove" }));
});
