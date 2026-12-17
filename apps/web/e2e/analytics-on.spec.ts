import { gunzipSync } from "node:zlib";
import { expect, test, type Page, type Request } from "@playwright/test";
import { ALLOWED } from "../src/lib/analytics";
import { openPlan } from "./helpers";

// Runs against the build made with a made-up key (`npm run build:analytics`). PostHog's host there is posthog.test,
// which this test answers itself, so nothing leaves the computer and every request body can be read.
const POSTHOG = "http://posthog.test:4175";
test.use({
  userAgent:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36",
});

interface Sent {
  event: string;
  properties: Record<string, unknown>;
}

/** The events in a request to PostHog, whether it is gzipped, base64 or plain JSON. */
function eventsIn(request: Request): Sent[] {
  const body = request.postDataBuffer();
  if (!body || !new URL(request.url()).pathname.startsWith("/e")) {
    return [];
  }
  let text: string;
  try {
    text = gunzipSync(body).toString("utf8");
  } catch {
    text = body.toString("utf8");
  }
  if (text.startsWith("data=")) {
    text = Buffer.from(decodeURIComponent(text.slice(5)), "base64").toString("utf8");
  }
  const parsed = JSON.parse(text) as Sent | Sent[] | { batch: Sent[] };
  return "batch" in parsed ? parsed.batch : Array.isArray(parsed) ? parsed : [parsed];
}

async function record(page: Page) {
  // PostHog does not count browsers that say they are driven by a program, which this one is.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "webdriver", { get: () => false });
  });
  const requests: Request[] = [];
  const hosts = new Set<string>();
  page.on("request", (request) => {
    hosts.add(new URL(request.url()).host);
    if (request.url().startsWith(POSTHOG)) {
      requests.push(request);
    }
  });
  await page.route(`${POSTHOG}/**`, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" },
      body: JSON.stringify({ status: 1, featureFlags: {}, config: {} }),
    }),
  );
  return {
    hosts,
    events: () => requests.flatMap(eventsIn),
    requests: () => requests,
    urls: () => requests.map((request) => request.url()),
  };
}

/** What PostHog adds to every event itself: an anonymous id for this visit (kept in memory only) and the project key. */
const POSTHOG_OWN = new Set(["distinct_id", "token"]);
const BUILT_IN = new Set(["$pageview", "$pageleave", "$exception", "$web_vitals", "$set"]);

test("with a key, only the allowed events leave, with only the allowed properties and no address query", async ({
  page,
}) => {
  const sent = await record(page);
  await openPlan(page, "?zip=78701&type=llc&employees=3&payroll=90000&sells=1");
  await page.getByRole("tab", { name: /Obligations/ }).click();
  await page.getByRole("tab", { name: /What if/ }).click();
  await page.getByRole("tab", { name: /Obligations/ }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download .ics" }).click();
  await download;
  await expect.poll(() => sent.events().some((e) => e.event === "plan_generated")).toBe(true);
  await expect.poll(() => sent.events().some((e) => e.event === "ics_downloaded")).toBe(true);

  const events = sent.events();
  expect(events.length).toBeGreaterThan(2);
  const allowedNames = new Set<string>(Object.keys(ALLOWED));
  for (const { event, properties } of events) {
    if (BUILT_IN.has(event)) {
      // page views name the page, not the form: no query string, no fragment
      for (const key of ["$current_url", "$referrer", "$initial_referrer"]) {
        const value = properties[key];
        if (typeof value === "string") {
          expect(value, `${event} ${key}`).not.toMatch(/[?#]/);
        }
      }
      continue;
    }
    expect(allowedNames, `event ${event} is not allowed`).toContain(event);
    const custom = Object.keys(properties).filter((key) => !key.startsWith("$") && !POSTHOG_OWN.has(key));
    const extra = custom.filter((key) => !ALLOWED[event as keyof typeof ALLOWED].includes(key));
    expect(extra, `${event} carries properties that are not allowed`).toEqual([]);
  }

  const plan = events.find((e) => e.event === "plan_generated")!;
  expect(plan.properties).toMatchObject({ zip: "78701", entityType: "llc", employees: 3, payroll: 90000 });
  // what is reported about the tabs is which, never what was in them
  expect(events.filter((e) => e.event === "tab_viewed").map((e) => e.properties.tab)).toEqual(
    expect.arrayContaining(["items", "whatif"]),
  );
  // the log lines carry the same few attributes, and no ZIP code
  for (const request of sent.requests().filter((r) => r.url().includes("/logs"))) {
    expect(request.postData() ?? "").not.toContain("78701");
  }
  // nothing in any request names the person or the plan itself
  for (const url of sent.urls()) {
    expect(url).not.toMatch(/zip=78701|@/);
  }
  expect([...sent.hosts].sort()).toEqual(["bo.test:4174", "posthog.test:4175"]);
});

test("with a key, no cookie or stored identity is written, and the page says what it records", async ({
  page,
  context,
}) => {
  await record(page);
  await openPlan(page, "?zip=78701&type=llc");
  await page.waitForLoadState("networkidle");
  expect(await context.cookies()).toEqual([]);
  const keys = await page.evaluate(() => [...Object.keys(localStorage), ...Object.keys(sessionStorage)]);
  expect(keys.filter((key) => /^ph_|posthog/i.test(key))).toEqual([]);
  await expect(page.getByText(/records usage with PostHog/)).toBeVisible();
});

test("with Do Not Track on, nothing is sent", async ({ browser }) => {
  const context = await browser.newContext({
    baseURL: "http://bo.test:4174",
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36",
  });
  await context.addInitScript(() => {
    Object.defineProperty(navigator, "doNotTrack", { get: () => "1" });
  });
  const page = await context.newPage();
  const sent = await record(page);
  await openPlan(page, "?zip=78701&type=llc");
  await page.waitForLoadState("networkidle");
  expect(sent.urls()).toEqual([]);
  await context.close();
});
