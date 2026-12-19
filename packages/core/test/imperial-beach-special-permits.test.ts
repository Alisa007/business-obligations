import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const profile: BusinessProfile = {
  state: "CA",
  county: "San Diego",
  city: "Imperial Beach",
  entityType: "llc",
  isFormed: true,
  inUnincorporatedArea: false,
  homeBased: false,
};

const plan = (patch: Partial<BusinessProfile> = {}) =>
  evaluate({ ...profile, ...patch }, { asOf: "2026-12-19" });
const item = (title: string, patch: Partial<BusinessProfile> = {}) =>
  plan(patch).items.find((entry) => entry.title === title);

it("matches Imperial Beach home and sign prerequisites to the corresponding business profile", () => {
  const home = "Document Imperial Beach home occupation compliance";
  const signs = "Check Imperial Beach sign permits";
  expect(item(home, { homeBased: true })?.description).toContain("home occupation standards");
  expect(item(home)).toBeUndefined();
  expect(item(signs, { hasSignage: true })?.description).toContain("30 days or less");
  expect(item(signs)).toBeUndefined();
});

it("distinguishes tenant, coastal and right-of-way reviews", () => {
  const tenant = { activities: ["tenant-improvement"] } satisfies Partial<BusinessProfile>;
  const row = "Get an Imperial Beach right-of-way work permit";
  expect(
    item("Get a Imperial Beach building permit before construction work", tenant)?.description,
  ).toContain("change of occupancy");
  expect(item("Check Imperial Beach coastal permit applicability", tenant)?.description).toContain(
    "nonexempt",
  );
  expect(item(row, tenant)).toBeUndefined();
  expect(item(row, { activities: ["right-of-way-work"] })?.description).toContain("city easement");
});

it("keeps the sidewalk license and short-term-rental requirements scoped", () => {
  const sidewalk = "Obtain an Imperial Beach sidewalk vendor permit";
  const shortTerm = "Confirm Imperial Beach short-term rental zoning";
  expect(item(sidewalk, { activities: ["sidewalk-vending"] })?.description).toContain("peddler");
  expect(item(sidewalk, { activities: ["food-truck"] })).toBeUndefined();
  expect(item(shortTerm, { activities: ["short-term-rental"] })?.description).toContain("mixed-use zone");
  expect(item(shortTerm, { activities: ["hotel"] })).toBeUndefined();
  expect(
    item("File Imperial Beach’s monthly city lodging tax return", { activities: ["hotel"] })?.description,
  ).toContain("14%");
});

it("keeps event roles separate without inventing a calendar date", () => {
  const host = "Check Imperial Beach event organizer permits";
  const vendor = "Check Imperial Beach event food vendor paperwork";
  expect(item(host, { activities: ["event-organizer"] })?.description).toContain("90 days");
  expect(item(vendor, { activities: ["event-organizer"] })).toBeUndefined();
  expect(item(host, { activities: ["temporary-food-vendor"] })).toBeUndefined();
  const p = { ...profile, activities: ["temporary-food-vendor"] } satisfies BusinessProfile;
  const result = evaluate(p, { asOf: "2026-12-19" });
  const entry = result.items.find((i) => i.title === vendor);
  expect(entry?.description).toContain("San Diego County");
  expect(localize(result, es).items.find((i) => i.id === entry?.id)?.description).toContain(
    "condado de San Diego",
  );
  const { events } = buildCalendar(p, { from: "2026-12-19", to: "2027-12-18" });
  expect(events.some((event) => event.title === vendor)).toBe(false);
});
