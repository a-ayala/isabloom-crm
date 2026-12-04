import { expect, Then, When } from "./fixtures";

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
  await page.getByLabel("The style", { exact: true }).fill(words);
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
