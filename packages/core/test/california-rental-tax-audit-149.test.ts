import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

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
