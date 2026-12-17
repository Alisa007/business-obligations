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
  ["Pasadena", "Los Angeles", "Obtain a Pasadena sidewalk vending permit", "Pasadena Public Health"],
  [
    "Long Beach",
    "Los Angeles",
    "Get a Long Beach sidewalk vendor business license and permit",
    "renews with payment",
  ],
  [
    "South Pasadena",
    "Los Angeles",
    "Obtain a South Pasadena sidewalk vending permit",
    "Los Angeles County mobile food permit",
  ],
  ["Laguna Woods", "Orange", "Obtain and renew a Laguna Woods sidewalk vending permit", "60 calendar days"],
  [
    "Laguna Niguel",
    "Orange",
    "Obtain and renew a Laguna Niguel sidewalk vending permit",
    "no general business license",
  ],
  [
    "San Diego",
    "San Diego",
    "Obtain a San Diego sidewalk vending permit and vendor ID",
    "not a 30-day advance filing deadline",
  ],
  [
    "Palmdale",
    "Los Angeles",
    "Obtain a Palmdale special business permit for sidewalk vending",
    "at least 30 days before",
  ],
  ["Norco", "Riverside", "Obtain a Norco sidewalk vending permit", "up to one year"],
  ["Orange", "Orange", "Obtain a City of Orange sidewalk vending permit", "an earlier date"],
] as const;
const countyTitle = "Register sidewalk vending in unincorporated Los Angeles County";
const cityLosAngeles = "Obtain a Los Angeles sidewalk and park vending permit";
const item = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.title === title);
const events = (p: BusinessProfile) => buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events;
const translated = (title: string, desc: string) => {
  expect(localizeText(title, es)).not.toBe(title);
  expect(localizeText(desc, es)).not.toBe(desc);
};

describe("California sidewalk vending jurisdiction and renewal rules (batch 131)", () => {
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
    expect(item(p, countyTitle)).toBeUndefined();
    expect(events(p).some((e) => e.title === title)).toBe(false);
  });

  it("routes LA County unincorporated vending distinctly from the City of Los Angeles and food permitting", () => {
    const county = profile("East Los Angeles", "Los Angeles", true);
    const city = profile("Los Angeles", "Los Angeles");
    const registration = item(county, countyTitle);
    if (!registration) {
      throw new Error("Missing LA County sidewalk vending registration");
    }
    expect(registration).toMatchObject({ category: "permit", jurisdiction: "county", kind: "prompt" });
    expect(registration.description).toContain("separate county public health approval");
    expect(registration.url[0]).toContain("opportunity.lacounty.gov");
    expect(item(city, cityLosAngeles)).toBeDefined();
    expect(item(city, countyTitle)).toBeUndefined();
    expect(item({ ...county, activities: ["food-truck"] }, countyTitle)).toBeUndefined();
    expect(item(county, cityLosAngeles)).toBeUndefined();
    expect(events(county).some((e) => e.title === countyTitle)).toBe(false);
    translated(countyTitle, registration.description);
  });
});
