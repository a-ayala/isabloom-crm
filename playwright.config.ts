import { defineConfig, devices } from "@playwright/test";
import { defineBddConfig } from "playwright-bdd";

// The end-to-end suite is written as plain-English features in e2e/features, with the
// steps that drive the browser in e2e/steps. `npm run e2e` turns them into Playwright tests.
const testDir = defineBddConfig({
  features: "e2e/features/*.feature",
  steps: "e2e/steps/*.ts",
});

export default defineConfig({
  testDir,
  // Scenarios share one local database, so they run one at a time.
  workers: 1,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL: "http://localhost:4322", trace: "retain-on-failure", ...devices["Desktop Chrome"] },
  webServer: {
    command: "node e2e/serve.mjs",
    url: "http://localhost:4322",
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
