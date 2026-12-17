import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-12";
const profile = (city: string, county: string, inUnincorporatedArea = false): BusinessProfile => ({
  city,
  county,
  state: "CA",
  entityType: "llc",
  naics: "541611",
  activities: ["sidewalk-vending"],
  inUnincorporatedArea,
});
const cities = [
  ["Folsom", "Sacramento", "Obtain a Folsom sidewalk vendor permit", "for each sidewalk vendor"],
  [
    "Gilroy",
    "Santa Clara",
    "Obtain and renew a Gilroy sidewalk vending permit",
    "valid registration sticker",
  ],
  [
    "La Puente",
    "Los Angeles",
    "Obtain a La Puente mobile vending permit for sidewalk sales",
    "stationary or roaming sidewalk vendor",
  ],
  [
    "South El Monte",
    "Los Angeles",
    "Obtain and renew a South El Monte sidewalk vending permit",
    "12-month anniversary",
  ],
  [
    "Pico Rivera",
    "Los Angeles",
    "Obtain and renew a Pico Rivera sidewalk vending permit",
    "at least 30 calendar days before expiry",
  ],
  [
    "Hawthorne",
    "Los Angeles",
    "Obtain and renew a Hawthorne sidewalk vending permit",
    "city finance director",
  ],
  [
    "Cudahy",
    "Los Angeles",
    "Obtain a Cudahy sidewalk vending permit",
    "does not replace Cudahy's city permit",
  ],
  ["Maywood", "Los Angeles", "Obtain and renew a Maywood sidewalk vending permit", "12-month anniversary"],
  [
    "Lynwood",
    "Los Angeles",
    "Obtain and renew a Lynwood sidewalk vending permit",
    "renewal form and applicable renewal fee",
  ],
  [
    "El Centro",
    "Imperial",
    "Obtain an El Centro mobile vendor permit for sidewalk sales",
    "select the sidewalk vendor category",
  ],
] as const;
const item = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.title === title);
const events = (p: BusinessProfile) => buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events;
const translated = (title: string, desc: string) => {
  expect(localizeText(title, es)).not.toBe(title);
  expect(localizeText(desc, es)).not.toBe(desc);
};

describe("California sidewalk vending jurisdiction and renewal rules (batch 138)", () => {
  it.each(cities)("uses the dedicated %s sidewalk vendor route", (city, county, title, detail) => {
    const p = profile(city, county);
    const permit = item(p, title);
    if (!permit) {
      throw new Error(`Missing city vending permit for ${city}`);
    }
    expect(permit).toMatchObject({
      category: "permit",
      jurisdiction: "city",
      kind: "prompt",
      provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
    });
    expect(permit.description).toContain(detail);
    expect(permit.due).toBeUndefined();
    expect(permit.url[0]).toMatch(/^https:\/\//);
    translated(title, permit.description);
    expect(item({ ...p, city: "Sacramento", county: "Sacramento" }, title)).toBeUndefined();
    expect(item({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
    expect(item({ ...p, activities: ["food-truck"] }, title)).toBeUndefined();
    expect(item({ ...p, activities: [] }, title)).toBeUndefined();
    expect(events(p).some((e) => e.title === title)).toBe(false);
  });

  it("distinguishes Cudahy city licensing from the county unincorporated registration", () => {
    const title = "Obtain a Cudahy sidewalk vending permit";
    const city = profile("Cudahy", "Los Angeles");
    expect(item(city, title)?.description).toContain("for unincorporated locations");
    expect(item(profile("East Los Angeles", "Los Angeles", true), title)).toBeUndefined();
  });
});
