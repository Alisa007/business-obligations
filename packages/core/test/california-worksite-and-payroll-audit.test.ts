import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const profile = (city: string, county: string, extra?: Partial<BusinessProfile>): BusinessProfile => ({
  entityType: "llc",
  state: "CA",
  city,
  county,
  employeeCount: 2,
  ...extra,
});
const plan = (p: BusinessProfile) => evaluate(p, { asOf: "2026-12-09" }).items;
const countyWage = "los-angeles-ca.unincorporated-minimum-wage";
const hotelRule = "los-angeles-ca.unincorporated-hotel-worker-protections";
const cityScheduling = "los-angeles.city-fair-work-week";
const cityHiring = "los-angeles.city-fair-chance-hiring";
const sfLeave = "sf.public-health-emergency-leave";
const byKey = (p: BusinessProfile, key: string) => plan(p).find((item) => item.id.endsWith(`:${key}`));

describe("California worksite and payroll corrections", () => {
  it("does not present Alameda County zoning as an Oakland city approval", () => {
    for (const city of ["Oakland", "Piedmont", "Berkeley", "Fremont"]) {
      const items = plan(profile(city, "Alameda"));
      expect(items.some((i) => i.jurisdiction === "county" && i.obligationType === "zoning")).toBe(false);
      expect(items.some((i) => i.obligationType === "property_tax_return")).toBe(true);
    }
    for (const p of [
      profile("Castro Valley", "Alameda"),
      profile("Hayward", "Alameda County", { activities: ["unincorporated-alameda-site"] }),
    ]) {
      const zoning = plan(p).find((i) => i.jurisdiction === "county" && i.obligationType === "zoning");
      expect(zoning?.kind).toBe("prompt");
      expect(zoning?.description).toContain("unincorporated addresses");
    }
  });

  it("separates the county wage from city wage jurisdictions and keeps uncertain addresses conditional", () => {
    const p = profile("Altadena", "Los Angeles County");
    const wage = byKey(p, countyWage);
    expect(wage).toMatchObject({ kind: "prompt", jurisdiction: "county" });
    expect(wage?.description).toContain("$18.47 per hour beginning July 1, 2026");
    for (const city of [
      "Los Angeles",
      "Van Nuys",
      "Pasadena",
      "City of Pasadena",
      "West Hollywood",
      "La Cañada Flintridge",
    ]) {
      expect(byKey(profile(city, "Los Angeles"), countyWage)).toBeUndefined();
    }
    expect(byKey(profile("Unverified postal area", "Los Angeles"), countyWage)?.due).toBeUndefined();
    expect(byKey(profile("Altadena", "Los Angeles", { employeeCount: 0 }), countyWage)).toBeUndefined();
  });

  it("adds county hotel workplace protections, not a generic lodging tax or restaurant rule", () => {
    const rule = byKey(profile("Altadena", "Los Angeles", { naics: "721110" }), hotelRule);
    expect(rule?.kind).toBe("prompt");
    expect(rule?.description).toMatch(/4,500.*3,500.*double pay.*October 1, 2026/);
    expect(byKey(profile("Altadena", "Los Angeles", { industry: "restaurant" }), hotelRule)).toBeUndefined();
    expect(
      byKey(profile("Altadena", "Los Angeles", { activities: ["short-term-rental"] }), hotelRule),
    ).toBeUndefined();
    expect(byKey(profile("Pasadena", "Los Angeles", { naics: "721110" }), hotelRule)).toBeUndefined();
    expect(
      byKey(profile("Altadena", "Los Angeles", { activities: ["hotel-housekeeping-contractor"] }), hotelRule),
    ).toBeDefined();
  });

  it("distinguishes city hiring and retail scheduling from an explicitly unincorporated postal address", () => {
    for (const p of [
      profile("Los Angeles", "Los Angeles", { industry: "retail" }),
      profile("Van Nuys", "Los Angeles", { naics: "4523" }),
    ]) {
      const scheduling = byKey(p, cityScheduling);
      expect(scheduling).toMatchObject({ jurisdiction: "city", kind: "prompt" });
      expect(scheduling?.description).toMatch(/300 employees worldwide.*14 days/);
      expect(byKey(p, cityHiring)?.description).toMatch(
        /10 or more qualifying employees.*five business days/,
      );
    }
    const p = profile("Los Angeles", "Los Angeles", {
      industry: "retail",
      activities: ["unincorporated-la-county-worksite"],
    });
    expect(byKey(p, cityScheduling)).toBeUndefined();
    expect(byKey(p, cityHiring)).toBeUndefined();
    expect(byKey(p, countyWage)).toBeDefined();
    expect(
      byKey(profile("Los Angeles", "Los Angeles", { industry: "restaurant" }), cityScheduling),
    ).toBeUndefined();
    expect(byKey(profile("Pasadena", "Los Angeles", { industry: "retail" }), cityHiring)).toBeUndefined();
  });

  it("shows emergency leave in San Francisco as a separate coverage check, not a blanket annual deadline", () => {
    const p = profile("San Francisco", "San Francisco");
    const leave = byKey(p, sfLeave);
    expect(leave).toMatchObject({ jurisdiction: "city", kind: "prompt" });
    expect(leave?.description).toMatch(/100 or more employees worldwide.*80 hours.*January 1/);
    expect(leave?.due).toBeUndefined();
    expect(byKey(profile("Daly City", "San Mateo"), sfLeave)).toBeUndefined();
  });

  it("adds four statewide employer steps without fixed calendar dates and localizes their labels", () => {
    const p = profile("Los Angeles", "Los Angeles", { naics: "445110" });
    const result = evaluate(p, { asOf: "2026-12-09" });
    const spanish = localize(result, es);
    const expected = {
      "ca.final-wages-at-separation": /72 hours.*30 days/,
      "ca.new-hire-wage-notice": /first day.*seven calendar days/,
      "ca.itemized-wage-statements": /semimonthly.*last four digits/,
      "ca.indoor-heat-illness-prevention": /82°F.*87°F/,
    };
    for (const [key, body] of Object.entries(expected)) {
      const step = byKey(p, key);
      expect(step?.description).toMatch(body);
      expect(step?.due).toBeUndefined();
      expect(spanish.items.find((i) => i.id === step?.id)?.title).not.toBe(step?.title);
      expect(byKey({ ...p, employeeCount: 0 }, key)).toBeUndefined();
    }
    const calendar = toICS(buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events);
    expect(calendar).not.toMatch(
      /itemized wage statements|indoor heat|final California wages|Fair Work Week/,
    );
  });
});
