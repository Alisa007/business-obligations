import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-12";
const rows = [
  [
    "El Monte",
    "Los Angeles",
    "Get an El Monte business license for covered residential rentals",
    "license",
    "with one or more units",
  ],
  [
    "South San Francisco",
    "San Mateo",
    "Check South San Francisco’s license for rentals longer than 30 days",
    "license",
    "excludes owner-occupied dwellings",
  ],
  [
    "Santa Clara",
    "Santa Clara",
    "Check Santa Clara’s rental unit tax and affidavit",
    "payment",
    "three or more rental units in the city",
  ],
  [
    "Rancho Cucamonga",
    "San Bernardino",
    "Check Rancho Cucamonga’s rental business tax on contiguous property",
    "payment",
    "on contiguous city property",
  ],
  [
    "Sacramento",
    "Sacramento",
    "Check Sacramento’s residential rental business operations tax",
    "payment",
    "with fewer than four units from paying this particular tax",
  ],
  [
    "Berkeley",
    "Alameda",
    "Use the correct Berkeley rental business tax classification",
    "payment",
    "not a blanket license exemption",
  ],
  [
    "Oakland",
    "Alameda",
    "Report Oakland residential rent on the business tax renewal",
    "payment",
    "annual gross rental receipts",
  ],
  [
    "Long Beach",
    "Los Angeles",
    "Check Long Beach’s residential rental business license tax unit count",
    "payment",
    "counting owner-occupied units or rooms",
  ],
  [
    "Orange",
    "Orange",
    "Report gross apartment rental receipts to the City of Orange",
    "payment",
    "report gross rental receipts",
  ],
  [
    "San Jose",
    "Santa Clara",
    "Use San José’s residential rental unit count for business tax",
    "payment",
    "number of rental units rather than the usual employee-based schedule",
  ],
] as const;
const item = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.title === title);

describe("California city residential rental business taxes (batch 147)", () => {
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
  it("keeps Long Beach and Sacramento inspections distinct from their rental taxes", () => {
    const longBeach: BusinessProfile = {
      city: "Long Beach",
      county: "Los Angeles",
      state: "CA",
      entityType: "llc",
      naics: "531110",
    };
    expect(
      item(longBeach, "Register qualifying Long Beach rental properties for inspection")?.description,
    ).toContain("excluding permitted ADUs and JADUs");
    expect(item(longBeach, "Renew Long Beach business license")?.description).toContain(
      "separate property-specific tax rules",
    );
    const sacramento: BusinessProfile = { ...longBeach, city: "Sacramento", county: "Sacramento" };
    expect(
      item(sacramento, "Register covered Sacramento properties for rental housing inspections"),
    ).toBeDefined();
  });
});
