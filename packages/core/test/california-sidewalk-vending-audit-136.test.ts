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
  ["Upland", "San Bernardino", "Obtain and renew an Upland sidewalk vending permit", "12-month anniversary"],
  [
    "Rancho Cucamonga",
    "San Bernardino",
    "Obtain and renew a Rancho Cucamonga sidewalk vending permit",
    "12-month anniversary",
  ],
  ["Ontario", "San Bernardino", "Obtain an Ontario sidewalk vendor permit", "skip the county health step"],
  ["Fontana", "San Bernardino", "Obtain a Fontana sidewalk vending permit", "site plan to Planning"],
  [
    "San Gabriel",
    "Los Angeles",
    "Obtain a San Gabriel sidewalk vending permit",
    "commercial general liability insurance",
  ],
  [
    "Bell Gardens",
    "Los Angeles",
    "Obtain Bell Gardens sidewalk vending and worker permits",
    "for each listed participant",
  ],
  [
    "Victorville",
    "San Bernardino",
    "Apply for a Victorville sidewalk vendor license",
    "mobile vehicle vendor route",
  ],
  [
    "Twentynine Palms",
    "San Bernardino",
    "Obtain a Twentynine Palms sidewalk vending permit",
    "transient seller permit",
  ],
  [
    "Santa Paula",
    "Ventura",
    "Obtain and renew a Santa Paula sidewalk vending permit",
    "at least 14 days before",
  ],
  [
    "Port Hueneme",
    "Ventura",
    "Obtain a Port Hueneme sidewalk vending license",
    "current California law bars local authorities",
  ],
] as const;
const item = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.title === title);
const events = (p: BusinessProfile) => buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events;
const translated = (title: string, desc: string) => {
  expect(localizeText(title, es)).not.toBe(title);
  expect(localizeText(desc, es)).not.toBe(desc);
};

describe("California sidewalk vending jurisdiction and renewal rules (batch 136)", () => {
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
});
