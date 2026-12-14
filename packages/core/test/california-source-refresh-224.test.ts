import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, findCity, findCounty, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const current = [
  ["Lindsay", "https://lindsay.ca.us/DocumentCenter/View/1176/Transient-Occupancy-Tax-Form"],
  ["Lemoore", "https://www.lemoore.gov/304/Business-License"],
  ["Menifee", "https://menifee.ca.gov/m/faq?cat=28"],
  ["Riverbank", "https://www.riverbank.org/DocumentCenter/View/5082/Business-License-Application-Packet"],
  [
    "Santa Monica",
    "https://www.santamonica.gov/process-explainers/how-to-apply-for-a-home-share-business-license",
  ],
  ["San Anselmo", "https://sananselmo.gov/122/Business-Licenses"],
  [
    "Tracy",
    "https://www.cityoftracy.org/files/assets/city/v/1/ced/documents/planning-division/mobile-food-vendor-license-application-form-english-72225-1.pdf",
  ],
] as const;

describe("California filing and application paths (batch 224)", () => {
  it.each(current)("keeps the current official path for %s", (name, url) => {
    expect(JSON.stringify(findCity("CA", name))).toContain(url);
  });

  it("keeps Mendocino's separate form for businesses without an in-county base", () => {
    expect(JSON.stringify(findCounty("CA", "Mendocino"))).toContain(
      "https://www.mendocinocounty.gov/files/assets/public/v/1/ttc/documents/20290923-out-of-county-bl-application.pdf",
    );
  });

  it("distinguishes Lindsay home occupations from sidewalk vendors and avoids synthetic dates", () => {
    const base: BusinessProfile = {
      state: "CA",
      city: "Lindsay",
      county: "Tulare",
      entityType: "llc",
    };
    const home = { ...base, homeBased: true };
    const vendor: BusinessProfile = { ...base, activities: ["sidewalk-vending"] };
    const homeTitle = "Obtain Lindsay’s Home Occupation Permit";
    const vendorTitle = "Obtain Lindsay’s Sidewalk Vending Permit";
    const row = (p: BusinessProfile, title: string) => evaluate(p).items.find((i) => i.title === title);
    expect(row(home, homeTitle)?.url?.join()).toContain("/DocumentCenter/View/1503/");
    expect(row(vendor, vendorTitle)?.url?.join()).toContain("/DocumentCenter/View/1508/");
    expect(row(home, vendorTitle)).toBeUndefined();
    expect(row(vendor, homeTitle)).toBeUndefined();
    expect(row({ ...home, inUnincorporatedArea: true }, homeTitle)).toBeUndefined();
    expect(row({ ...vendor, inUnincorporatedArea: true }, vendorTitle)).toBeUndefined();
    expect(localizeText(row(vendor, vendorTitle)!.description, es)).toContain("condado de Tulare");
    expect(
      buildCalendar(vendor, { from: "2026-12-14", to: "2027-12-14" }).events.some(
        (event) => event.itemId === row(vendor, vendorTitle)?.id,
      ),
    ).toBe(false);
  });
});
