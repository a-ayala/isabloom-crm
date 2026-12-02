import type { Page } from "@playwright/test";
import { expect, expectNoError, openJob, Then, When } from "./fixtures";

async function addConsultation(
  page: Page,
  world: { clientName: string | null; jobTitle: string | null },
  c: { mode: string; title: string; date?: string; time?: string; notes?: string },
) {
  await page.goto("/calendar");
  await page.locator("#clientId").selectOption({ label: world.clientName! });
  await page.locator("#jobId").selectOption({ label: `${world.clientName}: ${world.jobTitle}` });
  await page.locator("#mode").selectOption({ label: c.mode });
  await page.locator("#date").fill(c.date ?? "");
  if (c.time) await page.locator("#time").fill(c.time);
  await page.locator("#title").fill(c.title);
  if (c.notes) await page.locator("#notes").fill(c.notes);
  await page.getByRole("button", { name: "Add to calendar" }).click();
  await expectNoError(page);
}

When(
  "I add a {string} consultation {string} for the job on {string} at {string}",
  async ({ page, world }, mode: string, title: string, date: string, time: string) => {
    await addConsultation(page, world, { mode, title, date, time });
  },
);

When(
  "I add an {string} consultation {string} for the job with notes {string}",
  async ({ page, world }, mode: string, title: string, notes: string) => {
    await addConsultation(page, world, { mode, title, notes });
  },
);

Then("the job lists the consultation {string} held by {string}", async ({ page, world }, title: string, mode: string) => {
  await openJob(page, world);
  const panel = page.locator("section").filter({ has: page.getByRole("heading", { name: "Consultations" }) });
  await expect(panel).toContainText(title);
  await expect(panel).toContainText(mode);
});
