import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-12";
const rows = [
  [
    "Pasadena",
    "Los Angeles",
    "Check Pasadena’s business tax permit for multifamily rental buildings",
    "license",
    "three or more units",
  ],
  [
    "Culver City",
    "Los Angeles",
    "Check Culver City’s rental business tax and fire inspection thresholds",
    "license",
    "exactly three units",
  ],
  [
    "Burbank",
    "Los Angeles",
    "Use Burbank’s residential rental unit schedule for business tax",
    "payment",
    "instead of a general employee schedule",
  ],
  [
    "Gardena",
    "Los Angeles",
    "Use Gardena’s residential rental business license form",
    "license",
    "one form per property deed",
  ],
  [
    "Ventura",
    "Ventura",
    "Use Ventura’s business tax application for residential rentals",
    "license",
    "normal zoning clearance step",
  ],
  [
    "Santa Monica",
    "Los Angeles",
    "Use Santa Monica’s residential property lessor business license",
    "license",
    "lease or sublease residential property",
  ],
  [
    "Fresno",
    "Fresno",
    "Check Fresno’s business tax for four or more rented homes",
    "payment",
    "four or more separate living units",
  ],
  [
    "Riverside",
    "Riverside",
    "Check Riverside’s business tax certificate and gross rents",
    "payment",
    "more than one residential rental unit",
  ],
] as const;
const item = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.title === title);

describe("California city residential rental business taxes (batch 148)", () => {
  it.each(rows)("uses the rental-specific rule for %s", (city, county, title, category, detail) => {
    const p: BusinessProfile = {
      city,
      county,
      state: "CA",
      entityType: "llc",
      naics: "531110",
      inUnincorporatedArea: false,
    };
    const rule = item(p, title);
    if (!rule) {
      throw new Error(`Missing rule: ${title}`);
    }
    expect(rule).toMatchObject({
      jurisdiction: "city",
      category,
      kind: "prompt",
      provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
    });
    expect(rule.description).toContain(detail);
    expect(rule.due).toBeUndefined();
    expect(rule.url[0]).toMatch(/^https:\/\//);
    expect(localizeText(title, es)).not.toBe(title);
    expect(localizeText(rule.description, es)).not.toBe(rule.description);
    expect(item({ ...p, city: "Redding", county: "Shasta" }, title)).toBeUndefined();
    expect(item({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
    expect(item({ ...p, naics: "721110", activities: ["short-term-rental"] }, title)).toBeUndefined();
    expect(item({ ...p, naics: "541611", activities: [] }, title)).toBeUndefined();
    expect(
      item({ ...p, naics: undefined, activities: ["long-term-residential-rental"] }, title),
    ).toBeDefined();
    expect(
      buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events.some((e) => e.title === title),
    ).toBe(false);
  });

  it("preserves the distinct registration prerequisites and exemptions", () => {
    const rental: BusinessProfile = {
      city: "Inglewood",
      county: "Los Angeles",
      state: "CA",
      entityType: "llc",
      naics: "531110",
    };
    const registry = item(rental, "File Inglewood’s annual residential property registration");
    const glendale = item(
      { ...rental, city: "Glendale" },
      "Renew Glendale’s business registration before it expires",
    );
    const culver = item(
      { ...rental, city: "Culver City" },
      "Check Culver City’s business tax notice and February delinquency cutoff",
    );
    for (const [rule, text] of [
      [registry, "any property manager"],
      [glendale, "multiple residential dwellings"],
      [culver, "separate rental property thresholds"],
    ] as const) {
      expect(rule?.description).toContain(text);
      expect(localizeText(rule?.description ?? "", es)).not.toBe(rule?.description);
    }
  });
});
