import { defineConfig } from "@playwright/test";

const PORT = 4173;
const ANALYTICS_PORT = 4174;
/** A name that is not "localhost", which is where analytics is always off: it points at this computer. */
const HOST_RULES = "MAP bo.test 127.0.0.1, MAP posthog.test 127.0.0.1";

/**
 * Browser tests of the built site: `npm run e2e` (once: `npx playwright install chromium`). They serve the static
 * export in `out/`, so build it first with `npm run build:web` from the repository root. The analytics tests need a
 * second build, with a made-up PostHog key (`npm run build:analytics -w @business-obligations/web`), in `out-analytics/`.
 */
export default defineConfig({
  testDir: "./e2e",
  // One picture per screen, without the browser and system in its name (the pictures are made on Linux).
  snapshotPathTemplate: "{testDir}/{testFileName}-snapshots/{arg}{ext}",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    launchOptions: { args: [`--host-resolver-rules=${HOST_RULES}`] },
  },
  projects: [
    { name: "chromium", testIgnore: /analytics-on\.spec/, use: { browserName: "chromium" } },
    {
      name: "analytics",
      testMatch: /analytics-on\.spec/,
      use: { browserName: "chromium", baseURL: `http://bo.test:${ANALYTICS_PORT}` },
    },
  ],
  webServer: [
    { command: `npx serve out -l ${PORT}`, port: PORT, reuseExistingServer: !process.env.CI },
    {
      command: `npx serve out-analytics -l ${ANALYTICS_PORT}`,
      port: ANALYTICS_PORT,
      reuseExistingServer: !process.env.CI,
    },
  ],
});
