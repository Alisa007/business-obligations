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
    "Palm Springs",
    "Riverside",
    "Obtain Palm Springs sidewalk vending approvals",
    "private-property vending as a separate land-use permit route",
  ],
  ["Indio", "Riverside", "Obtain and renew an Indio sidewalk vending permit", "12-month anniversary"],
  ["Coachella", "Riverside", "Obtain a Coachella sidewalk vending permit", "city’s renewal application"],
  [
    "Eastvale",
    "Riverside",
    "Obtain an Eastvale sidewalk vending permit",
    "city’s sidewalk vendor permit checklist",
  ],
  [
    "Huntington Park",
    "Los Angeles",
    "Obtain a Huntington Park sidewalk vendor permit",
    "not automatically from the city sidewalk permit",
  ],
  [
    "San Bernardino",
    "San Bernardino",
    "Obtain and renew a City of San Bernardino sidewalk vending permit",
    "unless an earlier date is printed",
  ],
  [
    "Oxnard",
    "Ventura",
    "Check the Oxnard residential sidewalk vendor permit",
    "in an Oxnard residential area",
  ],
  [
    "Thousand Oaks",
    "Ventura",
    "Obtain and renew a Thousand Oaks sidewalk vendor permit",
    "must be submitted by December 1",
  ],
  ["Perris", "Riverside", "Obtain and renew a Perris sidewalk vending license", "at least 90 days before"],
] as const;
const item = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.title === title);
const events = (p: BusinessProfile) => buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events;
const translated = (title: string, desc: string) => {
  expect(localizeText(title, es)).not.toBe(title);
  expect(localizeText(desc, es)).not.toBe(desc);
};

describe("California sidewalk vending jurisdiction and renewal rules (batch 135)", () => {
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

  it("routes unincorporated Riverside County vending to Transportation, not city or food licensing", () => {
    const title = "Obtain a sidewalk vendor permit in unincorporated Riverside County";
    const unincorporated = profile("Idyllwild", "Riverside", true);
    const incorporated = profile("Indio", "Riverside");
    const permit = item(unincorporated, title);
    if (!permit) {
      throw new Error("Missing Riverside County sidewalk vendor permit");
    }
    expect(permit).toMatchObject({ jurisdiction: "county", category: "permit", kind: "prompt" });
    expect(permit.description).toContain("Business (Stormwater) Registration Certificate");
    expect(permit.description).toContain("separate Riverside County mobile food approval");
    expect(localizeText(permit.description, es)).toContain("aguas pluviales");
    expect(item(incorporated, title)).toBeUndefined();
    expect(item(incorporated, "Obtain and renew an Indio sidewalk vending permit")).toBeDefined();
    expect(item({ ...unincorporated, activities: ["food-truck"] }, title)).toBeUndefined();
    expect(item(profile("East Los Angeles", "Los Angeles", true), title)).toBeUndefined();
    expect(events(unincorporated).some((e) => e.title === title)).toBe(false);
  });
});
