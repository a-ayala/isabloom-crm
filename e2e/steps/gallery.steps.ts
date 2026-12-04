import path from "node:path";
import type { Page } from "@playwright/test";
import { expect, submit, Then, When } from "./fixtures";

const fixture = (name: string) => path.join("e2e", "fixtures", name);
const photo = (page: Page, name: string) => page.locator(`[data-photo="${name}"]`);

/** Choosing photos adds them straight away, one at a time, then the page comes back with what was added. */
export async function addToGallery(page: Page, files: string[], album?: string) {
  await page.goto("/gallery");
  if (album) await page.locator(`[data-album="${album}"] a`).click();
  await page.locator("[data-add-photos] input[type=file]").setInputFiles(files.map(fixture));
  await page.waitForURL(/notice=|error=/);
  const error = new URL(page.url()).searchParams.get("error");
  if (error) throw new Error(`The app said: ${error}`);
}

When("I add the photos {string} and {string} to the gallery", async ({ page }, one: string, two: string) => {
  await addToGallery(page, [one, two]);
});

When("I make the album {string}", async ({ page }, name: string) => {
  await page.goto("/gallery");
  await page.getByLabel("New album").fill(name);
  await submit(page, page.getByRole("button", { name: "Make album" }));
});

When("I add the photo {string} to the album {string}", async ({ page }, file: string, album: string) => {
  await addToGallery(page, [file], album);
});

When("I move the photo {string} to the album {string}", async ({ page }, name: string, album: string) => {
  await page.goto("/gallery");
  const card = photo(page, name);
  await card.getByLabel("Album").selectOption({ label: album });
  await submit(page, card.getByRole("button", { name: "Save" }));
});

When("I open the album {string}", async ({ page }, album: string) => {
  await page.goto("/gallery");
  await page.locator(`[data-album="${album}"] a`).click();
  await page.waitForURL(/album=/);
});

When("I take the album away", async ({ page }) => {
  await page.getByText("Album settings").click();
  await submit(page, page.getByRole("button", { name: "Take this album away" }));
});

Then("the album {string} holds {int} photo(s)", async ({ page }, album: string, count: number) => {
  await page.goto("/gallery");
  await expect(page.locator(`[data-album="${album}"]`)).toContainText(`${count} photo`);
});

Then("the gallery shows no albums", async ({ page }) => {
  await expect(page.locator("[data-albums] [data-album]")).toHaveCount(0);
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

Then("the gallery shows {int} photos outside the albums", async ({ page }, count: number) => {
  await page.goto("/gallery");
  await expect(page.locator("[data-photo]")).toHaveCount(count);
});
