import { expect, type Locator, type Page } from "@playwright/test";
import { createBdd, test as base } from "playwright-bdd";

/** What a scenario remembers between steps: the Couple it is working on, by their binder's address and their names. */
type World = { coupleUrl: string | null; names: string | null };

export const test = base.extend<{ world: World }>({
  world: async ({}, use) => use({ coupleUrl: null, names: null }),
});
export const { Given, When, Then } = createBdd(test);
export { expect };

/** Opens the binder of the Couple the scenario is working on. */
export async function openCouple(page: Page, world: World) {
  if (!world.coupleUrl) throw new Error("No couple yet: add one first.");
  await page.goto(world.coupleUrl);
}

/** The id of the Couple the scenario is working on, for pages that take it, such as a new invoice. */
export function coupleId(world: World) {
  if (!world.coupleUrl) throw new Error("No couple yet: add one first.");
  return world.coupleUrl.split("/").at(-1)!;
}

/** The Entries in the open binder. */
export const entries = (page: Page) => page.locator("[data-section=entries] [data-entry]");

/** Opens the binder, then the Entry of a kind (Note, Invoice, Link…) that shows this text, and waits for it to open. */
export async function openEntry(page: Page, world: World, kind: string, text = "") {
  await openCouple(page, world);
  await entries(page).and(page.locator(`[data-entry="${kind}"]`)).filter({ hasText: text }).first().getByRole("link").click();
  await page.waitForURL((url) => !url.pathname.startsWith("/couples/") || url.pathname.endsWith("/day"));
  await page.waitForLoadState();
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
