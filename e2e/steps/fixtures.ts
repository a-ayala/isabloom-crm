import { expect, type Page } from "@playwright/test";
import { createBdd, test as base } from "playwright-bdd";

/** What a scenario remembers between steps: the Job it is working on. */
type World = { jobUrl: string | null; clientName: string | null; jobTitle: string | null };

export const test = base.extend<{ world: World }>({
  world: async ({}, use) => use({ jobUrl: null, clientName: null, jobTitle: null }),
});
export const { Given, When, Then } = createBdd(test);
export { expect };

/** Opens the Job the scenario is working on. */
export async function openJob(page: Page, world: World) {
  if (!world.jobUrl) throw new Error("No job yet: create one first.");
  await page.goto(world.jobUrl);
}

/** Waits for the redirect after a form post and fails on an error banner. */
export async function expectNoError(page: Page) {
  await page.waitForLoadState();
  const url = new URL(page.url());
  const error = url.searchParams.get("error");
  if (error) throw new Error(`The app said: ${error}`);
}
