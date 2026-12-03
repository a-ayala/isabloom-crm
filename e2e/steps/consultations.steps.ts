import type { Page } from "@playwright/test";
import { expect, openJob, submit, Then, When } from "./fixtures";

async function addConsultation(
  page: Page,
  world: { clientName: string | null; jobTitle: string | null },
  c: { mode: string; title: string; date?: string; time?: string; notes?: string },
) {
  await page.goto("/calendar");
  await page.locator("#clientId").selectOption({ label: world.clientName! });
  await page.locator("#work").selectOption({ label: `${world.clientName}: ${world.jobTitle}` });
  await page.locator("#mode").selectOption({ label: c.mode });
  await page.locator("#date").fill(c.date ?? "");
  if (c.time) await page.locator("#time").fill(c.time);
  await page.locator("#title").fill(c.title);
  if (c.notes) await page.locator("#notes").fill(c.notes);
  await submit(page, page.getByRole("button", { name: "Add to calendar" }));
}

When(
  "I add a(n) {string} consultation {string} for the job on {string} at {string}",
  async ({ page, world }, mode: string, title: string, date: string, time: string) => {
    await addConsultation(page, world, { mode, title, date, time });
  },
);

When(
  "I add a(n) {string} consultation {string} on the job page on {string} at {string}",
  async ({ page, world }, mode: string, title: string, date: string, time: string) => {
    await openJob(page, world);
    await page.getByText("Add a consultation", { exact: true }).click();
    await page.locator("#c-mode").selectOption({ label: mode });
    await page.locator("#c-date").fill(date);
    await page.locator("#c-time").fill(time);
    await page.locator("#c-title").fill(title);
    await submit(page, page.getByRole("button", { name: "Add consultation" }));
  },
);

Then("the job lists the consultation {string} held by {string}", async ({ page, world }, title: string, mode: string) => {
  await openJob(page, world);
  const panel = page.locator("[data-consultations]");
  await expect(panel).toContainText(title);
  await expect(panel).toContainText(mode);
});

/** A consultation's row on the job page. */
const consultationRow = (page: Page, title: string) => page.locator(`[data-consultation="${title}"]`);

When("I change the consultation {string} on the job page to {string} on {string}", async ({ page, world }, title: string, newTitle: string, date: string) => {
  await openJob(page, world);
  const row = consultationRow(page, title);
  await row.getByText("Edit", { exact: true }).click();
  await row.getByLabel("What").fill(newTitle);
  await row.getByLabel("Date").fill(date);
  await submit(page, row.getByRole("button", { name: "Save consultation" }));
});

When("I remove the consultation {string} on the job page", async ({ page, world }, title: string) => {
  await openJob(page, world);
  await submit(page, consultationRow(page, title).getByRole("button", { name: "Remove" }));
});

Then("the job doesn't list the consultation {string}", async ({ page, world }, title: string) => {
  await openJob(page, world);
  await expect(consultationRow(page, title)).toHaveCount(0);
});

Then("consultations can't be held over email", async ({ page, world }) => {
  await openJob(page, world);
  await expect(page.locator("#c-mode option")).toHaveText(["In person", "Video call"]);
});
