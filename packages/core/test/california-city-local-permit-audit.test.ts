import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const opts = { asOf: "2026-12-20" };
const profile = (city: string, county: string, details: Partial<BusinessProfile> = {}): BusinessProfile => ({
  city,
  county,
  state: "CA",
  entityType: "llc",
  isFormed: true,
  inUnincorporatedArea: false,
  homeBased: false,
  ...details,
});
const get = (p: BusinessProfile, title: string) => evaluate(p, opts).items.find((x) => x.title === title);

it("does not direct Temple City contractors to the online renewal portal", () => {
  const p = profile("Temple City", "Los Angeles", { naics: "236118" });
  const row = get(p, "Check Temple City’s business license renewal schedule");
  expect(row?.description).toMatch(/Contractors must contact the city instead of renewing online/);
  expect(row?.description).toContain("Other businesses can use online renewal");
  expect(row?.nextDue).toBeUndefined();
});

it.each([
  ["Lynwood", "Get the Lynwood home occupation permit", "Apply to Planning once", "ecode360.com"],
  ["South Gate", "Get the South Gate home occupation permit", "Cottage food operations", "ecode360.com"],
  [
    "San Marino",
    "Check San Marino home occupation zoning",
    "$50 annual home occupation tax",
    "codelibrary.amlegal.com",
  ],
])("adds a city-specific %s home business pathway", (city, title, description, source) => {
  const p = profile(city, "Los Angeles", { homeBased: true });
  expect(get(p, title)?.description).toContain(description);
  expect(get(p, title)?.url?.join(" ")).toContain(source);
  expect(get({ ...p, homeBased: false }, title)).toBeUndefined();
  expect(get({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
});

it.each([
  [
    "Banning",
    "Riverside",
    "Get Banning's sidewalk vending temporary use permit",
    "not the permit for motorized",
    "banningca.gov",
  ],
  [
    "Hesperia",
    "San Bernardino",
    "Get a Hesperia sidewalk vending permit",
    "alongside the vending permit",
    "hesperiaca.gov",
  ],
  [
    "Pomona",
    "Los Angeles",
    "Get and renew a Pomona sidewalk vending permit",
    "annual expiration",
    "pomonaca.gov",
  ],
])("distinguishes %s sidewalk vending from mobile vehicles", (city, county, title, description, source) => {
  const p = profile(city, county, { activities: ["sidewalk-vending"] });
  expect(get(p, title)?.description).toContain(description);
  expect(get(p, title)?.url?.join(" ")).toContain(source);
  expect(get({ ...p, activities: ["food-truck"] }, title)).toBeUndefined();
});

it.each([
  ["South Gate", "Los Angeles", "Check South Gate's parking lot event permit", "two weeks"],
  ["Barstow", "San Bernardino", "Apply for Barstow's event temporary use permit", "20 days"],
])("shows %s event timing to organizers rather than food vendors", (city, county, title, description) => {
  const p = profile(city, county, { activities: ["event-organizer"] });
  expect(get(p, title)?.description).toContain(description);
  expect(get({ ...p, activities: ["temporary-food-vendor"] }, title)).toBeUndefined();
  expect(
    buildCalendar(p, { from: "2026-12-20", to: "2027-12-20" }).events.some((e) => e.title === title),
  ).toBe(false);
});

it("keeps Temple City sidewalk dining a conditional restaurant check", () => {
  const title = "Check Temple City sidewalk café approval";
  const p = profile("Temple City", "Los Angeles", { naics: "722511" });
  expect(get(p, title)?.description).toMatch(/If your restaurant proposes.*encroachment permit/);
  expect(get(profile("Temple City", "Los Angeles"), title)).toBeUndefined();
  const translated = localize(evaluate(p, opts), es).items.find(
    (row) => row.title === "Verifique la autorización de Temple City para mesas en la acera",
  );
  expect(translated?.description).toContain("ocupación");
});
