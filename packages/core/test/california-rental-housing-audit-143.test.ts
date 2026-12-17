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
    "Concord",
    "Contra Costa",
    "Register covered Concord residential rentals each year",
    "registration",
    "covered-unit chart",
  ],
  [
    "Cudahy",
    "Los Angeles",
    "Register covered Cudahy residential rental units annually",
    "registration",
    "longer than 30 consecutive days",
  ],
  [
    "Inglewood",
    "Los Angeles",
    "File Inglewood’s annual residential property registration",
    "registration",
    "even if a covered property is not presently rented",
  ],
  [
    "Culver City",
    "Los Angeles",
    "Register covered Culver City rental units by July 31",
    "registration",
    "by July 31 each year",
  ],
  [
    "Santa Monica",
    "Los Angeles",
    "Register new covered Santa Monica tenancies",
    "registration",
    "within 30 days of the new tenancy’s start",
  ],
  [
    "El Cerrito",
    "Contra Costa",
    "Register covered El Cerrito rentals for inspection",
    "registration",
    "separate from the Rent Registry and city business license",
  ],
  [
    "Oxnard",
    "Ventura",
    "Register covered Oxnard residential rentals annually",
    "registration",
    "an exemption from only one",
  ],
  [
    "Palo Alto",
    "Santa Clara",
    "Check Palo Alto’s Rental Registry for properties with three or more units",
    "registration",
    "January 19, 2027",
  ],
  [
    "East Palo Alto",
    "San Mateo",
    "Register covered East Palo Alto units and report tenancy changes",
    "registration",
    "within 30 days after the tenancy starts",
  ],
  [
    "West Hollywood",
    "Los Angeles",
    "Register covered West Hollywood rental units and new tenancies",
    "registration",
    "within 30 days of move-in",
  ],
] as const;

const item = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.title === title);

describe("California municipal long-term rental housing programs (batch 143)", () => {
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

  it("keeps Palo Alto’s cycle and local registration triggers distinct", () => {
    expect(item(profile("Palo Alto", "Santa Clara"), cities[7][2])?.description).toContain(
      "program year 2026–27",
    );
    expect(item(profile("East Palo Alto", "San Mateo"), cities[8][2])?.description).toContain("January 1");
    expect(item(profile("El Cerrito", "Contra Costa"), cities[5][2])?.description).toContain(
      "every two years",
    );
    expect(item(profile("Inglewood", "Los Angeles"), cities[2][2])?.description).toContain(
      "two or more residential units",
    );
    expect(item(profile("West Hollywood", "Los Angeles"), cities[9][2])?.description).toContain(
      "outside rent limits",
    );
  });
});
