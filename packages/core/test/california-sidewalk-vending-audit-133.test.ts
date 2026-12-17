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
    "Oceanside",
    "San Diego",
    "Obtain an Oceanside sidewalk vendor business license",
    "not just the generic business license form",
  ],
  [
    "Carlsbad",
    "San Diego",
    "Check Carlsbad vending equipment permits for sidewalk carts",
    "for each conveyance",
  ],
  [
    "Encinitas",
    "San Diego",
    "Obtain an Encinitas sidewalk vending operations permit",
    "insurance expiration",
  ],
  [
    "Cathedral City",
    "Riverside",
    "Obtain and renew a Cathedral City sidewalk vending permit",
    "one year after issuance",
  ],
  ["Vista", "San Diego", "Obtain Vista sidewalk vendor and cart approvals", "start of July 1"],
  [
    "West Hollywood",
    "Los Angeles",
    "Obtain and renew a West Hollywood sidewalk vendor license",
    "30 calendar days before",
  ],
  [
    "Covina",
    "Los Angeles",
    "Obtain and renew a Covina sidewalk vending permit",
    "Renewal requires a new application",
  ],
  [
    "Redondo Beach",
    "Los Angeles",
    "Obtain a Redondo Beach sidewalk vendor permit",
    "expires with the business license",
  ],
  [
    "Manhattan Beach",
    "Los Angeles",
    "Obtain a Manhattan Beach sidewalk vending permit",
    "annual sidewalk vending permit application",
  ],
  [
    "Arcadia",
    "Los Angeles",
    "Obtain an Arcadia sidewalk vending permit",
    "unless it shows an earlier expiration date",
  ],
] as const;
const item = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.title === title);
const events = (p: BusinessProfile) => buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events;
const translated = (title: string, desc: string) => {
  expect(localizeText(title, es)).not.toBe(title);
  expect(localizeText(desc, es)).not.toBe(desc);
};

describe("California sidewalk vending jurisdiction and renewal rules (batch 133)", () => {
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
