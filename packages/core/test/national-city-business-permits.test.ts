import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const business: BusinessProfile = {
  state: "CA",
  county: "San Diego",
  city: "National City",
  entityType: "llc",
  isFormed: true,
  inUnincorporatedArea: false,
  homeBased: false,
};
const options = { asOf: "2026-12-19" };
const plan = (patch: Partial<BusinessProfile> = {}) => evaluate({ ...business, ...patch }, options);
const item = (title: string, patch: Partial<BusinessProfile> = {}) =>
  plan(patch).items.find((entry) => entry.title === title);

it("distinguishes National City's license expiration from the regular annual tax due date", () => {
  const id = "Review applicable local licenses and permits in National City";
  expect(item(id)?.description).toMatch(/before doing business.*December 31.*January 1.*March 1/);
  const events = buildCalendar(business, { from: "2026-12-19", to: "2027-03-02" }).events;
  const renewal = events.filter((event) => event.title === item(id)?.title);
  expect(renewal.map((event) => event.date)).toEqual(["2027-01-01"]);
});

it("separates zoning clearance, home occupation, fire inspection and signs", () => {
  expect(item("Submit National City’s business clearance form")).toBeUndefined();
  expect(
    item("Submit National City’s business clearance form", { activities: ["business-relocation"] }),
  ).toBeDefined();
  const home = { homeBased: true } satisfies Partial<BusinessProfile>;
  expect(item("Submit National City’s business clearance form", home)).toBeDefined();
  expect(item("Submit National City’s Home Occupation Permit application", home)?.description).toContain(
    "written permission",
  );
  expect(item("Schedule a National City business fire inspection", home)).toBeUndefined();
  expect(
    item("Schedule a National City business fire inspection", { buildingUse: "commercial" })?.description,
  ).toContain("48 hours");
  expect(item("Check National City’s sign permit", { hasSignage: true })?.description).toContain("exempt");
  expect(item("Check National City’s sign permit")).toBeUndefined();
});

it("adds rental licensing and the last-day city lodging tax cycle without a weekend rollover", () => {
  const rental = { activities: ["short-term-rental"] } satisfies Partial<BusinessProfile>;
  expect(item("Check National City’s short-term rental permit", rental)?.description).toContain(
    "Chapter 6.30",
  );
  expect(item("Check National City’s short-term rental permit", { activities: ["hotel"] })).toBeUndefined();
  const tax = plan(rental).items.find(
    (entry) => entry.title === "Use National City’s monthly lodging tax return",
  );
  expect(tax?.description).toContain("10% lodging tax");
  expect(plan().items.some((entry) => entry.title === "Use National City’s monthly lodging tax return")).toBe(
    false,
  );
  const events = buildCalendar({ ...business, ...rental }, { from: "2027-01-01", to: "2027-03-01" }).events;
  expect(events.filter((event) => event.title === tax?.title).map((event) => event.date)).toEqual([
    "2027-01-31",
    "2027-02-28",
  ]);
});

it("routes city right-of-way and event permits to the right activities and city boundary", () => {
  const row = { activities: ["right-of-way-work"] } satisfies Partial<BusinessProfile>;
  expect(item("Check National City’s right-of-way permit", row)).toBeDefined();
  expect(
    item("Check National City’s right-of-way permit", { ...row, inUnincorporatedArea: true }),
  ).toBeUndefined();
  const host = { activities: ["event-organizer"] } satisfies Partial<BusinessProfile>;
  const food = { activities: ["temporary-food-vendor"] } satisfies Partial<BusinessProfile>;
  expect(item("Check National City’s event organizer permit", host)?.description).toContain("45, 15 or 5");
  expect(item("Check San Diego County food permits for National City events", host)).toBeUndefined();
  expect(item("Check National City’s event organizer permit", food)).toBeUndefined();
  const vendor = item("Check San Diego County food permits for National City events", food);
  expect(vendor?.description).toContain("county health clearance");
  expect(localize(plan(food), es).items.find((entry) => entry.id === vendor?.id)?.description).toContain(
    "aprobación sanitaria",
  );
});
