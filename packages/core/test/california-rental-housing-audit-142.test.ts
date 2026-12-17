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
    "Fresno",
    "Fresno",
    "Register covered Fresno residential rental properties",
    "registration",
    "does not remove the registration step",
  ],
  [
    "Sacramento",
    "Sacramento",
    "Register covered Sacramento properties for rental housing inspections",
    "registration",
    "even if the city has not contacted you",
  ],
  [
    "Richmond",
    "Contra Costa",
    "Check Richmond’s recurring residential rental inspection and fees",
    "payment",
    "three-year inspection cycle",
  ],
  [
    "Alameda",
    "Alameda",
    "Register covered Alameda rental units and update tenancies",
    "registration",
    "within 30 days of its start",
  ],
  [
    "Santa Cruz",
    "Santa Cruz",
    "Register covered Santa Cruz residential rentals for inspection",
    "registration",
    "within 60 days of acquiring it or converting it",
  ],
  [
    "Berkeley",
    "Alameda",
    "Check Berkeley’s annual rental housing safety inspection",
    "recordkeeping",
    "by July 1 each year",
  ],
  [
    "Antioch",
    "Contra Costa",
    "Submit Antioch’s rental dwelling inspection registration packet",
    "registration",
    "requires submission within 30 days",
  ],
  [
    "San Jose",
    "Santa Clara",
    "Check San José’s annual Residential Occupancy Permit",
    "permit",
    "building with three or more units",
  ],
  [
    "Modesto",
    "Stanislaus",
    "Register covered Modesto residential rental units",
    "registration",
    "Registration is free",
  ],
  [
    "Los Angeles",
    "Los Angeles",
    "Check Los Angeles multifamily rental inspections and fees",
    "payment",
    "at least two residential units and at least one is rented",
  ],
] as const;

const item = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.title === title);

describe("California municipal long-term rental housing programs (batch 142)", () => {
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

  it("retains registration, tenancy-change, local inspection and occupancy distinctions", () => {
    expect(item(profile("Fresno", "Fresno"), cities[0][2])?.description).toContain("inspection exemption");
    expect(item(profile("Alameda", "Alameda"), cities[3][2])?.description).toContain("rent-controlled unit");
    expect(item(profile("Berkeley", "Alameda"), cities[5][2])?.description).toContain(
      "separate from Rent Board registration",
    );
    expect(item(profile("San Jose", "Santa Clara"), cities[7][2])?.description).toContain(
      "original construction certificate",
    );
    expect(item(profile("Los Angeles", "Los Angeles"), cities[9][2])?.description).toContain(
      "separate from county programs",
    );
  });
});
