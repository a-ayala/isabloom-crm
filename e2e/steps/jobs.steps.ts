import { expect, Given, openJob, submit, Then, When } from "./fixtures";

Given("the studio book is empty", async ({ page }) => {
  await page.goto("/settings");
  await page.getByLabel("I understand this replaces every record").check();
  await submit(page, page.getByRole("button", { name: "Delete everything" }));
});

type Page = import("@playwright/test").Page;

/** Fills the new job form for a new client. A blank title is left for the app to fill in. */
async function newJob(page: Page, type: string, fields: { title: string; client: string; date: string; venue?: string; value?: string }) {
  await page.goto(`/jobs/new?type=${type}`);
  await page.locator("#newClient").fill(fields.client);
  await page.locator("#title").fill(fields.title);
  await page.locator("#date").fill(fields.date);
  if (fields.venue) await page.locator("#venue").fill(fields.venue);
  if (fields.value) await page.locator("#value").fill(fields.value);
  await submit(page, page.getByRole("button", { name: "Create job" }));
}

const remember = (page: Page, world: { jobUrl: string | null }, client: string, title: string) =>
  Object.assign(world, { jobUrl: new URL(page.url()).pathname, clientName: client, jobTitle: title });

Given(
  "a wedding enquiry {string} for {string} on {string} at {string}",
  async ({ page, world }, title: string, client: string, date: string, venue: string) => {
    await newJob(page, "wedding", { title, client, date, venue });
    remember(page, world, client, title);
  },
);

Given("an event {string} for {string} on {string}", async ({ page, world }, title: string, client: string, date: string) => {
  await newJob(page, "event", { title, client, date });
  remember(page, world, client, title);
});

Given(
  "a one-off order {string} for {string} on {string} worth {string}",
  async ({ page, world }, title: string, client: string, date: string, value: string) => {
    await newJob(page, "order", { title, client, date, value });
    remember(page, world, client, title);
  },
);

Given(
  "a contract {string} for {string} starting {string} every {string} at {string} per visit",
  async ({ page, world }, title: string, client: string, start: string, every: string, perVisit: string) => {
    await page.goto("/contracts/new");
    await page.locator("#newClient").fill(client);
    await page.locator("#title").fill(title);
    await page.locator("#startDate").fill(start);
    await page.locator("#everyWeeks").selectOption({ label: every.replace(/^1 /, "") });
    await page.locator("#perVisit").fill(perVisit);
    await submit(page, page.getByRole("button", { name: "Create contract" }));
    remember(page, world, client, title);
  },
);

Given("an event {string} on {string} added to the contract", async ({ page, world }, title: string, date: string) => {
  await openJob(page, world);
  await page.getByRole("link", { name: "Add a job" }).click();
  await page.locator("label").filter({ hasText: /^Event$/ }).click();
  await page.locator("#title").fill(title);
  await page.locator("#date").fill(date);
  await submit(page, page.getByRole("button", { name: "Create job" }));
  Object.assign(world, { contractUrl: world.jobUrl, jobUrl: new URL(page.url()).pathname, jobTitle: title });
});

When("I open the contract", async ({ page, world }) => {
  await page.goto(world.contractUrl ?? world.jobUrl!);
});

Then("the page shows {string}", async ({ page }, text: string) => {
  await expect(page.locator("main")).toContainText(text);
});

When("I open the job", async ({ page, world }) => openJob(page, world));
When("I reload the page", async ({ page }) => {
  await page.reload();
});

Given("I move the job to {string}", async ({ page, world }, stage: string) => {
  await openJob(page, world);
  await page.locator("#stage").selectOption(stage);
  await submit(page, page.locator("form:has(#stage)").getByRole("button", { name: "Move" }));
});

Then("the job is at the {string} stage", async ({ page, world }, stage: string) => {
  await openJob(page, world);
  await expect(page.locator("#stage")).toHaveValue(stage);
});

Then("the job's stages are {string}", async ({ page, world }, stages: string) => {
  await openJob(page, world);
  await expect(page.locator("#stage option")).toHaveText(stages.split(", "));
});

When("I mark the job lost because {string}", async ({ page, world }, reason: string) => {
  await openJob(page, world);
  await page.locator("#reason").selectOption({ label: reason });
  await submit(page, page.getByRole("button", { name: "Mark lost" }));
});

Then("I can't mark the job lost", async ({ page, world }) => {
  await openJob(page, world);
  await expect(page.getByRole("button", { name: "Mark lost" })).toHaveCount(0);
  // The page offers no button, and the app refuses the post as well.
  const origin = new URL(page.url()).origin;
  const jobId = new URL(world.jobUrl!, origin).pathname.split("/").at(-1)!;
  const res = await page.request.post(`${world.jobUrl!}?_action=work.lose`, { form: { jobId, reason: "budget" }, headers: { origin } });
  expect(new URL(res.url()).searchParams.get("error"), "the app should refuse to mark it lost").toBeTruthy();
});

Then("I'm told {string}", async ({ page }, message: string) => {
  await expect(page.getByRole("alert").filter({ hasText: message })).toBeVisible();
});

When("I reopen the job", async ({ page, world }) => {
  await openJob(page, world);
  await submit(page, page.getByRole("button", { name: "Reopen" }));
});

Then("the job shows {string}", async ({ page, world }, text: string) => {
  await openJob(page, world);
  await expect(page.locator("main")).toContainText(text);
});

/** Opens the list of one type of job and picks a filter, waiting until the filter is the one shown. */
async function jobsList(page: import("@playwright/test").Page, type: string, filter: string) {
  await page.goto(`/jobs?type=${type}`);
  const link = page.getByRole("navigation", { name: "Show" }).getByRole("link", { name: filter, exact: true });
  await link.click();
  await expect(link).toHaveAttribute("aria-current", "page");
  return page.locator("main ul");
}

Then("the {string} jobs filtered by {string} include {string}", async ({ page }, type: string, filter: string, client: string) => {
  await expect(await jobsList(page, type, filter)).toContainText(client);
});

Then("the {string} jobs filtered by {string} don't include {string}", async ({ page }, type: string, filter: string, client: string) => {
  await jobsList(page, type, filter);
  await expect(page.locator("main")).not.toContainText(client);
});

Then("the job's {string} is {string}", async ({ page, world }, label: string, value: string) => {
  await openJob(page, world);
  await expect(page.locator(`[data-stat="${label}"]`)).toContainText(value);
});

/** The job's Details: the enquiry, its consultations and the day, saved together. */
const detailsPanel = (page: Page) => page.locator("section").filter({ has: page.getByRole("heading", { name: "Details", exact: true }) });

When("I save the job details with:", async ({ page, world }, table: import("playwright-bdd").DataTable) => {
  await openJob(page, world);
  const details = detailsPanel(page);
  for (const row of table.hashes()) await details.getByLabel(row["field"]!, { exact: true }).fill(row["value"]!);
  await submit(page, details.getByRole("button", { name: "Save details" }));
});

Then("the job's {string} field says {string}", async ({ page, world }, field: string, value: string) => {
  await openJob(page, world);
  await expect(detailsPanel(page).getByLabel(field, { exact: true })).toHaveValue(value);
});

Then("the job's details don't ask for its value", async ({ page, world }) => {
  await openJob(page, world);
  await expect(detailsPanel(page).getByLabel("Value (£)")).toHaveCount(0);
});

When("I save the contract terms with:", async ({ page, world }, table: import("playwright-bdd").DataTable) => {
  await openJob(page, world);
  const terms = page.locator('form[data-form="terms"]');
  for (const row of table.hashes()) await terms.getByLabel(row["field"]!, { exact: true }).fill(row["value"]!);
  await submit(page, terms.getByRole("button", { name: "Save terms" }));
});

Then("a new job offers {string} as a venue", async ({ page }, venue: string) => {
  await page.goto("/jobs/new");
  await expect(page.locator(`#venue-venues option[value="${venue}"]`)).toHaveCount(1);
});

Then("a new job offers {int} venue(s)", async ({ page }, count: number) => {
  await page.goto("/jobs/new");
  await expect(page.locator("#venue-venues option")).toHaveCount(count);
});
