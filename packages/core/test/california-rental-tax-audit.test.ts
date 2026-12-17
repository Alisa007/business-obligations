import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import { describe, expect, it } from "vitest";

// california-rental-tax-audit-147.test.ts
{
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
}

// california-rental-tax-audit-148.test.ts
{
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
}

// california-rental-tax-audit-149.test.ts
{
  const asOf = "2026-12-12";
  const rows = [
    [
      "Los Angeles",
      "Los Angeles",
      "Check Los Angeles’ business tax certificate for residential rentals",
      "license",
      "four or more residential units across the City",
    ],
    [
      "Santa Rosa",
      "Sonoma",
      "Check Santa Rosa’s business tax threshold for residential rentals",
      "payment",
      "more than three dwelling units across the city",
    ],
    [
      "Richmond",
      "Contra Costa",
      "Maintain a Richmond business license for each rental property",
      "license",
      "each rental property",
    ],
    [
      "Livermore",
      "Alameda",
      "Check Livermore’s business license for two or more long-term rentals",
      "license",
      "the same owner has two or more",
    ],
    [
      "Redwood City",
      "San Mateo",
      "Distinguish Redwood City’s rental licensing and tax thresholds",
      "payment",
      "a total of more than three dwelling units",
    ],
    [
      "San Mateo",
      "San Mateo",
      "Report gross rental receipts for San Mateo’s residential lessor business tax",
      "payment",
      "rather than net rental income",
    ],
    [
      "San Pablo",
      "Contra Costa",
      "Check San Pablo’s business license for apartment properties with four or more units",
      "license",
      "living quarters used by the owner or manager",
    ],
  ] as const;
  const item = (p: BusinessProfile, title: string) =>
    evaluate(p, { asOf }).items.find((i) => i.title === title);
  describe("California city residential rental business taxes (batch 149)", () => {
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

    it.each([
      [
        "Beverly Hills",
        "Los Angeles",
        "Register covered Beverly Hills rental units and update tenancy changes",
        "registration",
        "upload a copy of the current business tax certificate",
      ],
      [
        "El Cerrito",
        "Contra Costa",
        "Obtain a El Cerrito business license or tax certificate",
        "license",
        "even for covered single-family homes and accessory dwelling units",
      ],
      [
        "San Diego",
        "San Diego",
        "Check San Diego Rental Unit Business Tax",
        "payment",
        "a county homeowner exemption does not exempt",
      ],
    ] as const)("clarifies the existing %s obligation", (city, county, title, category, detail) => {
      const p: BusinessProfile = { city, county, state: "CA", entityType: "llc", naics: "531110" };
      const rule = item(p, title);
      expect(rule?.category).toBe(category);
      expect(rule?.description.toLowerCase()).toContain(detail.toLowerCase());
      expect(localizeText(rule?.description ?? "", es)).not.toBe(rule?.description);
    });
    it("does not confuse San Pablo’s apartment license with the rent registry or inspections", () => {
      const p: BusinessProfile = {
        city: "San Pablo",
        county: "Contra Costa",
        state: "CA",
        entityType: "llc",
        naics: "531110",
      };
      expect(item(p, "Register covered San Pablo rental units and renew annually")).toBeDefined();
      expect(item(p, "Check San Pablo’s rental certificate of compliance")).toBeDefined();
    });
  });
}
