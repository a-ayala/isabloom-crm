import { expect, type Locator, type Page } from "@playwright/test";
import { createBdd, test as base } from "playwright-bdd";

/** What a scenario remembers between steps: the Enquiry and Wedding it is working on, and the couple's name. */
type World = { enquiryUrl: string | null; weddingUrl: string | null; clientName: string | null; title: string | null };

export const test = base.extend<{ world: World }>({
  world: async ({}, use) => use({ enquiryUrl: null, weddingUrl: null, clientName: null, title: null }),
});
export const { Given, When, Then } = createBdd(test);
export { expect };

/** Opens the Wedding the scenario is working on. */
export async function openWedding(page: Page, world: World) {
  if (!world.weddingUrl) throw new Error("No wedding yet: add or convert one first.");
  await page.goto(world.weddingUrl);
}

/** Opens the Enquiry the scenario is working on. */
export async function openEnquiry(page: Page, world: World) {
  if (!world.enquiryUrl) throw new Error("No enquiry yet: add one first.");
  await page.goto(world.enquiryUrl);
}

/** The current page's path, to remember a record by. */
export const here = (page: Page) => new URL(page.url()).pathname;

/**
 * Clicks a button that posts a form and waits for the page the post leads to. Returns the
 * app's error message when it refused, or null. Use `submit` unless a refusal is expected.
 */
export async function trySubmit(page: Page, button: Locator): Promise<string | null> {
  const posted = page.waitForResponse((r) => r.request().method() === "POST" && r.request().isNavigationRequest());
  const loaded = page.waitForEvent("load");
  await button.click();
  await posted;
  await loaded;
  await page.waitForLoadState();
  return new URL(page.url()).searchParams.get("error");
}

/** Posts a form through its button and fails with the app's own message if it refused. */
export async function submit(page: Page, button: Locator) {
  const error = await trySubmit(page, button);
  if (error) throw new Error(`The app said: ${error}`);
}

/** A Panel on the page, found by its heading. */
export const panel = (page: Page, title: string) =>
  page.locator("section").filter({ has: page.getByRole("heading", { name: title, exact: true }) });
