import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-12";
const rows = [
  [
    "",
    "Marin",
    "county",
    "Complete Marin County’s rental registry for covered unincorporated properties",
    "registration",
    "January 1, 2027",
  ],
  [
    "",
    "Marin",
    "county",
    "Check the annual Marin County health permit for covered multi-unit rentals",
    "permit",
    "with the health permit license application",
  ],
  [
    "San Pablo",
    "Contra Costa",
    "city",
    "Register covered San Pablo rental units and renew annually",
    "registration",
    "within 30 days of renting",
  ],
  [
    "San Pablo",
    "Contra Costa",
    "city",
    "Check San Pablo’s rental certificate of compliance",
    "permit",
    "less than 30 days left",
  ],
  [
    "Pinole",
    "Contra Costa",
    "city",
    "Update Pinole rental enrollment and keep the inspection certificate current",
    "recordkeeping",
    "once every three years even though program fees are billed annually",
  ],
  [
    "El Cerrito",
    "Contra Costa",
    "city",
    "Submit El Cerrito’s annual rent report with business license renewal",
    "filing",
    "does not replace rental inspection registration",
  ],
  [
    "Lancaster",
    "Los Angeles",
    "city",
    "Check Lancaster’s rental housing business license and inspection pathway",
    "license",
    "that the owner does not occupy",
  ],
  [
    "Santa Ana",
    "Orange",
    "city",
    "Register covered Santa Ana rental units or file the applicable exemption",
    "registration",
    "on or before July 1",
  ],
  [
    "Anaheim",
    "Orange",
    "city",
    "Complete Anaheim’s quality rental housing certification when notified",
    "recordkeeping",
    "60 days from the date on the letter",
  ],
] as const;
const item = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.title === title);

describe("California rental-housing rules (batch 146)", () => {
  it.each(rows)(
    "scopes the rental program for %s / %s",
    (city, county, jurisdiction, title, category, detail) => {
      const p: BusinessProfile = {
        city: city || "Marin City",
        county,
        state: "CA",
        entityType: "llc",
        naics: "531110",
        inUnincorporatedArea: jurisdiction === "county",
      };
      const found = item(p, title);
      if (!found) {
        throw new Error(`Missing applicable rule: ${title}`);
      }
      expect(found).toMatchObject({
        jurisdiction,
        category,
        kind: "prompt",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
      });
      expect(found.description).toContain(detail);
      expect(found.due).toBeUndefined();
      expect(found.url[0]).toMatch(/^https:\/\//);
      expect(localizeText(title, es)).not.toBe(title);
      expect(localizeText(found.description, es)).not.toBe(found.description);
      expect(item({ ...p, city: "Redding", county: "Shasta" }, title)).toBeUndefined();
      expect(item({ ...p, inUnincorporatedArea: !p.inUnincorporatedArea }, title)).toBeUndefined();
      expect(item({ ...p, naics: "721110", activities: ["short-term-rental"] }, title)).toBeUndefined();
      expect(item({ ...p, naics: "541611", activities: [] }, title)).toBeUndefined();
      expect(
        item({ ...p, naics: undefined, activities: ["long-term-residential-rental"] }, title),
      ).toBeDefined();
      expect(
        buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events.some((e) => e.title === title),
      ).toBe(false);
      if (jurisdiction === "county") {
        expect(item({ ...p, city: "San Rafael", inUnincorporatedArea: undefined }, title)).toBeUndefined();
        expect(item({ ...p, city: "Novato", inUnincorporatedArea: undefined }, title)).toBeUndefined();
      }
    },
  );
  it("distinguishes the Anaheim license threshold from the housing certification trigger", () => {
    const p: BusinessProfile = {
      city: "Anaheim",
      county: "Orange",
      state: "CA",
      entityType: "llc",
      naics: "531110",
    };
    const license = item(p, "Obtain and renew an Anaheim business tax certificate");
    if (!license) {
      throw new Error("Anaheim license guidance missing");
    }
    expect(license.description).toContain("five or more rental units");
    expect(license.description).toContain("counting units across Anaheim properties");
    expect(localizeText(license.description, es)).toContain("cinco o más viviendas");
    expect(
      item(p, "Complete Anaheim’s quality rental housing certification when notified")?.description,
    ).toContain("two or more");
  });
});
