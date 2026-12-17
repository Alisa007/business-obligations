import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-12";
const profile = (city: string, county: string): BusinessProfile => ({
  city,
  county,
  state: "CA",
  entityType: "llc",
  naics: "531110",
  inUnincorporatedArea: false,
});
const cities = [
  [
    "Davis",
    "Yolo",
    "Register covered Davis residential rental units",
    "registration",
    "within 60 days of construction, acquisition or conversion",
  ],
  [
    "Stockton",
    "San Joaquin",
    "Check Stockton’s residential rental inspection or self-certification",
    "recordkeeping",
    "at least once every four years",
  ],
  [
    "Beverly Hills",
    "Los Angeles",
    "Register covered Beverly Hills rental units and update tenancy changes",
    "registration",
    "within 30 days of signing",
  ],
  [
    "Bell Gardens",
    "Los Angeles",
    "Register covered Bell Gardens rentals by September 30",
    "registration",
    "by September 30 each year",
  ],
  [
    "San Leandro",
    "Alameda",
    "Register covered San Leandro rentals by January 31",
    "registration",
    "January 31, 2027",
  ],
  [
    "Mountain View",
    "Santa Clara",
    "Register covered Mountain View rentals and check the annual housing fee",
    "registration",
    "rather than treating the fee date as every registry deadline",
  ],
  [
    "Richmond",
    "Contra Costa",
    "Enroll Richmond rental property and register controlled tenancies",
    "registration",
    "each tenancy in a rent-controlled unit",
  ],
  [
    "Huntington Park",
    "Los Angeles",
    "Register and update covered Huntington Park rental units",
    "registration",
    "renew by December 30",
  ],
  [
    "Long Beach",
    "Los Angeles",
    "Register qualifying Long Beach rental properties for inspection",
    "registration",
    "excluding permitted ADUs and JADUs from the count",
  ],
  [
    "Los Angeles",
    "Los Angeles",
    "Submit the annual Los Angeles Rent Registry for covered units",
    "filing",
    "by the last day of February",
  ],
] as const;

const item = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.title === title);

describe("California municipal long-term rental housing programs (batch 144)", () => {
  it.each(cities)(
    "shows the %s requirement only in the appropriate profile",
    (city, county, title, category, detail) => {
      const p = profile(city, county);
      const obligation = item(p, title);
      if (!obligation) {
        throw new Error(`Missing rental housing requirement for ${city}`);
      }
      expect(obligation).toMatchObject({
        category,
        jurisdiction: "city",
        kind: "prompt",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
      });
      expect(obligation.description).toContain(detail);
      expect(obligation.due).toBeUndefined();
      expect(obligation.url[0]).toMatch(/^https:\/\//);
      expect(localizeText(title, es)).not.toBe(title);
      expect(localizeText(obligation.description, es)).not.toBe(obligation.description);
      expect(item({ ...p, city: "Redding", county: "Shasta" }, title)).toBeUndefined();
      expect(item({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
      expect(item({ ...p, inUnincorporatedArea: undefined }, title)).toBeDefined();
      expect(item({ ...p, naics: "721110", activities: ["short-term-rental"] }, title)).toBeUndefined();
      expect(item({ ...p, naics: "541611", activities: [] }, title)).toBeUndefined();
      expect(
        item({ ...p, naics: undefined, activities: ["long-term-residential-rental"] }, title),
      ).toBeDefined();
      expect(
        buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events.some((e) => e.title === title),
      ).toBe(false);
    },
  );

  it("keeps tenancy, filing and local unit-count triggers distinct", () => {
    expect(item(profile("Davis", "Yolo"), cities[0][2])?.description).toContain("before renting it");
    expect(item(profile("Stockton", "San Joaquin"), cities[1][2])?.description).toContain(
      "change in owner or management",
    );
    expect(item(profile("Long Beach", "Los Angeles"), cities[8][2])?.description).toContain(
      "within 60 days of acquiring",
    );
    expect(item(profile("Richmond", "Contra Costa"), cities[6][2])?.description).toContain(
      "separate from the city’s recurring rental inspection",
    );
    expect(item(profile("Los Angeles", "Los Angeles"), cities[9][2])?.description).toContain(
      "separate from the housing inspection process",
    );
  });
});
