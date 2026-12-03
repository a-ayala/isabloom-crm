import { expect, type Locator, type Page } from "@playwright/test";
import { createBdd, test as base } from "playwright-bdd";

/** What a scenario remembers between steps: the Job (or Contract) it is working on, and a Contract a Job was added to. */
type World = { jobUrl: string | null; clientName: string | null; jobTitle: string | null; contractUrl: string | null };

export const test = base.extend<{ world: World }>({
  world: async ({}, use) => use({ jobUrl: null, clientName: null, jobTitle: null, contractUrl: null }),
});
export const { Given, When, Then } = createBdd(test);
export { expect };

/** Opens the Job the scenario is working on. */
export async function openJob(page: Page, world: World) {
  if (!world.jobUrl) throw new Error("No job yet: create one first.");
  await page.goto(world.jobUrl);
}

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
