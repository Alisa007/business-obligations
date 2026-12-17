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
  [
    "Lancaster",
    "Los Angeles",
    "Obtain a Lancaster sidewalk vendor business license",
    "one year after issuance",
  ],
  ["National City", "San Diego", "Obtain a National City sidewalk vendor license", "Public Works"],
  [
    "Anaheim",
    "Orange",
    "Obtain an Anaheim sidewalk vendor permit",
    "not the motorized vehicle vending permit",
  ],
  [
    "Glendale",
    "Los Angeles",
    "Obtain a Glendale sidewalk vendor license",
    "through December 31 of its issue year",
  ],
  [
    "Wildomar",
    "Riverside",
    "Obtain and renew a Wildomar sidewalk vending permit",
    "six months after issuance",
  ],
  [
    "Santa Clarita",
    "Los Angeles",
    "Obtain a Santa Clarita sidewalk vendor permit",
    "separate peddler license",
  ],
  [
    "Santa Monica",
    "Los Angeles",
    "Obtain a Santa Monica sidewalk vendor permit",
    "same term as the city business license",
  ],
  [
    "Ventura",
    "Ventura",
    "Obtain and renew a Ventura sidewalk vending business permit",
    "at least 60 days before the June 30 expiration",
  ],
  ["Santa Clara", "Santa Clara", "Obtain a City of Santa Clara sidewalk vendor permit", "LiveScan"],
  [
    "Lake Elsinore",
    "Riverside",
    "Obtain a Lake Elsinore sidewalk vendor license",
    "shorter period specified by the city",
  ],
] as const;
const item = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.title === title);
const events = (p: BusinessProfile) => buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events;
const translated = (title: string, desc: string) => {
  expect(localizeText(title, es)).not.toBe(title);
  expect(localizeText(desc, es)).not.toBe(desc);
};

describe("California sidewalk vending jurisdiction and renewal rules (batch 132)", () => {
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
    expect(item({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
    expect(item({ ...p, activities: ["food-truck"] }, title)).toBeUndefined();
    expect(item({ ...p, activities: [] }, title)).toBeUndefined();
    expect(events(p).some((e) => e.title === title)).toBe(false);
  });
});
