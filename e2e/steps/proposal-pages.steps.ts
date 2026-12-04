import path from "node:path";
import type { Locator, Page } from "@playwright/test";
import { expect, Given, submit, Then, When } from "./fixtures";
import { addToGallery } from "./gallery.steps";

When("I put {string} under the part {string}", async ({ page }, title: string, part: string) => {
  const sections = page.locator("[data-section]");
  for (let i = 0; i < (await sections.count()); i++) {
    const s = sections.nth(i);
    if ((await s.locator('input[name$="_title"]').inputValue()) !== title) continue;
    await s.getByLabel("Part", { exact: true }).fill(part);
    return;
  }
  throw new Error(`No section "${title}".`);
});

When("I describe the style as {string}", async ({ page }, words: string) => {
  // A rich text field: type into its editor once it has replaced the text area.
  await page.locator("#style + .rich .rich-body").fill(words);
});

When("I see the proposal pages", async ({ page }) => {
  const href = await page.getByRole("link", { name: /See the proposal pages/ }).getAttribute("href");
  await page.goto(href!);
});

Then("the pages are the cover, the vision page, {int} pages of sections and the summary", async ({ page }, count: number) => {
  const pages = page.locator("[data-page]");
  await expect(pages).toHaveCount(count + 3);
  await expect(pages.nth(0)).toHaveAttribute("data-page", "cover");
  await expect(pages.nth(1)).toHaveAttribute("data-page", "vision");
  await expect(page.locator('[data-page="sections"]')).toHaveCount(count);
  await expect(pages.last()).toHaveAttribute("data-page", "summary");
});

Then("the page headed {string} shows {string} at {string}", async ({ page }, heading: string, title: string, price: string) => {
  const sheet = page.locator('[data-page="sections"]').filter({ has: page.getByRole("heading", { name: heading, exact: true }) });
  const section = sheet.locator(`[data-section="${title}"]`);
  await expect(section).toBeVisible();
  await expect(section.locator(".price")).toHaveText(price);
});

Then("the summary's total is {string}", async ({ page }, total: string) => {
  await expect(page.locator('[data-page="summary"] [data-total]')).toHaveText(total);
});

Then("the cover shows {string}, {string} and {string}", async ({ page }, one: string, two: string, date: string) => {
  const cover = page.locator('[data-page="cover"]');
  for (const text of [one, two]) await expect(cover).toContainText(text);
  // The cover sets the date in capitals with CSS; the words are as typed.
  await expect(cover).toContainText(date, { ignoreCase: true });
});

Then("the vision page shows {string} and {int} swatches", async ({ page }, words: string, count: number) => {
  const vision = page.locator('[data-page="vision"]');
  await expect(vision).toContainText(words);
  await expect(vision.locator("[data-swatches] > span")).toHaveCount(count);
});

Then("the preview shows {string}", async ({ page }, text: string) => {
  await expect(page.frameLocator("#preview").locator('[data-page="sections"]')).toContainText(text);
});

Given("the gallery has the photos {string} and {string}", async ({ page }, one: string, two: string) => {
  await addToGallery(page, [one, two]);
});

When("I add the new photo {string} for {string} from the photo picker", async ({ page }, file: string, title: string) => {
  const s = page.locator("[data-section]").filter({ has: page.locator(`input[name$="_title"][value="${title}"]`) });
  const picker = (await s.count()) ? s.locator("[data-photo-picker]") : page.locator("[data-section]").last().locator("[data-photo-picker]");
  await picker.getByRole("button", { name: "Choose photos" }).click();
  const dialog = page.locator("#photo-dialog");
  await dialog.getByLabel("New photos").setInputFiles(path.join("e2e", "fixtures", file));
  await expect(dialog.locator("[data-dialog-state]")).toContainText("Photo added");
  await dialog.getByRole("button", { name: "Done" }).click();
  await expect(picker.locator("[data-picked-photo]")).toHaveCount(1);
});

async function choosePhotos(page: Page, picker: Locator, names: string[]) {
  await picker.getByRole("button", { name: "Choose photos" }).click();
  const dialog = page.locator("#photo-dialog");
  for (const name of names) await dialog.locator(`[data-dialog-photo][data-name="${name}"] button`).click();
  await dialog.getByRole("button", { name: "Done" }).click();
  await expect(picker.locator("[data-picked-photo]")).toHaveCount(names.length);
}

When("I choose the photos {string} and {string} for the flowers", async ({ page }, one: string, two: string) => {
  await choosePhotos(page, page.locator('[data-photo-picker][data-name="flower_photo"]'), [one, two]);
});

When("I choose the photos {string} and {string} for {string}", async ({ page }, one: string, two: string, title: string) => {
  const sections = page.locator("[data-section]");
  for (let i = 0; i < (await sections.count()); i++) {
    const s = sections.nth(i);
    if ((await s.locator('input[name$="_title"]').inputValue()) !== title) continue;
    await choosePhotos(page, s.locator("[data-photo-picker]"), [one, two]);
    return;
  }
  throw new Error(`No section "${title}".`);
});

Then("{string} has {int} photos beside it", async ({ page }, title: string, count: number) => {
  const photos = page.locator(`[data-section="${title}"] [data-photos] img`);
  await expect(photos).toHaveCount(count);
  await expect.poll(() => photos.first().evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
});

Then("the flowers have {int} photos", async ({ page }, count: number) => {
  await expect(page.locator("[data-flower-photos] img")).toHaveCount(count);
});

Then("the page shows {string} at {string}", async ({ page }, title: string, price: string) => {
  await expect(page.locator(`[data-section="${title}"] .price`)).toHaveText(price);
});

When("I generate the PDF", async ({ page }) => {
  await submit(page, page.getByRole("button", { name: "Generate PDF" }));
});

When("I generate it again", async ({ page }) => {
  await submit(page, page.getByRole("button", { name: "Generate again" }));
});

Then("the proposal has one PDF attached", async ({ page }) => {
  await expect(page.locator("[data-pdf-link]")).toHaveCount(1);
  await expect(page.getByRole("status").or(page.locator("[role=alert]")).first()).toBeVisible();
  const link = page.locator("[data-pdf-link]");
  await expect(link).toContainText("Proposal PDF");
  const response = await page.request.get((await link.getAttribute("href"))!);
  expect(response.headers()["content-type"]).toBe("application/pdf");
  expect(response.headers()["content-disposition"]).toContain("Ada & Ben 15th June 2030.pdf");
  expect((await response.body()).subarray(0, 5).toString()).toBe("%PDF-");
});
