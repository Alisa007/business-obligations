import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const profile = (city: string, county: string, details?: Partial<BusinessProfile>): BusinessProfile => ({
  city,
  county,
  state: "CA",
  entityType: "llc",
  employeeCount: 2,
  ...details,
});
const checked = { asOf: "2026-12-09" };
const window = { from: "2027-01-01", to: "2027-12-31" };
const items = (p: BusinessProfile) => evaluate(p, checked).items;
const named = (p: BusinessProfile, name: string) => items(p).find((item) => item.title.includes(name));
const stateStep = (p: BusinessProfile, key: string) => items(p).find((item) => item.id.endsWith(`:${key}`));

describe("California permits and employment data", () => {
  it("uses the correct Alameda fire authority for contract cities and unincorporated premises", () => {
    const name = "Alameda County Fire Code Administration";
    for (const [city, activities] of [
      ["Castro Valley", []],
      ["Emeryville", []],
      ["City of Dublin", []],
      ["Livermore", ["unincorporated-alameda-site"]],
    ] as const) {
      const check = named(profile(city, "Alameda County", { activities: [...activities] }), name);
      expect(check).toMatchObject({ jurisdiction: "county", kind: "prompt", obligationType: "fire_permit" });
      expect(check?.url).toContain("https://fire.acgov.org/fire-prevention/");
    }
    for (const city of ["Oakland", "City of Alameda", "Fairview", "Albany", "Livermore"]) {
      expect(named(profile(city, "Alameda"), name)).toBeUndefined();
      expect(
        items(profile(city, "Alameda")).some((item) => item.obligationType === "property_tax_return"),
      ).toBe(true);
    }
  });

  it("confirms the Martinez business license and uses the tax due date rather than expiration", () => {
    const p = profile("Martinez", "Contra Costa", { employeeCount: 0 });
    const license = named(p, "a Martinez business license");
    expect(license?.jurisdiction).toBe("city");
    expect(license?.kind).not.toBe("prompt");
    expect(license?.nextDue).toBe("2027-01-01");
    expect(items(p).some((item) => item.ruleId === "local.business-license")).toBe(false);
    expect(license?.description).toMatch(/expire December 31.*due January 1/);
    const ics = toICS(buildCalendar(p, window).events);
    expect(ics).toContain("Martinez business license");
    expect(named(profile("Concord", "Contra Costa"), "a Martinez business license")).toBeUndefined();
  });

  it("distinguishes Piedmont's anniversary and rental schedules without guessing a fixed date", () => {
    const license = named(profile("Piedmont", "Alameda"), "a Piedmont business license");
    expect(license?.description).toMatch(/day before.*anniversary.*rental property tax is due March 1/);
    expect(license?.nextDue).toBeUndefined();
    expect(license?.due).toEqual({ type: "relative", from: "assigned" });
    expect(license?.frequency).toBe("annual");
    expect(license?.url).toContain(
      "https://ci.piedmont.ca.us/services/permits/business/renew-business-license",
    );
  });

  it("keeps conditional employer protections and event-driven record deadlines out of the ICS", () => {
    const p = profile("Oakland", "Alameda", { naics: "493110" });
    const expected = {
      "ca.outdoor-heat-illness-prevention": /above 80°F.*95°F/,
      "ca.wildfire-smoke-worker-protection": /AQI of 151.*above 500/,
      "ca.survivors-of-violence-leave-notice": /at hire, annually, upon request.*25 or more workers/,
      "ca.personnel-record-access-and-training": /30 calendar days.*35.*training records.*21 calendar days/,
      "ca.meal-and-rest-breaks": /longer than five hours.*ten hours.*three and a half hours/,
      "ca.warehouse-employee-quotas": /at least 100 nonexempt workers.*1,000/,
      "ca.white-collar-overtime-exemption": /\$70,304 in 2026.*\$72,384 starting January 1, 2027/,
    };
    const result = evaluate(p, checked);
    const spanish = localize(result, es);
    const calendar = toICS(buildCalendar(p, window).events);
    for (const [key, pattern] of Object.entries(expected)) {
      const step = stateStep(p, key);
      expect(step?.description).toMatch(pattern);
      expect(step?.due).toBeUndefined();
      expect(spanish.items.find((item) => item.id === step?.id)?.title).not.toBe(step?.title);
      expect(calendar).not.toContain(step?.title ?? "missing workplace check");
      expect(stateStep({ ...p, employeeCount: 0 }, key)).toBeUndefined();
    }
  });

  it("checks warehouse quota coverage without treating Californians' headcount as one site", () => {
    const key = "ca.warehouse-employee-quotas";
    expect(stateStep(profile("Oakland", "Alameda", { naics: "493110" }), key)?.kind).toBe("prompt");
    expect(
      stateStep(profile("Oakland", "Alameda", { activities: ["warehouse-distribution"] }), key),
    ).toBeDefined();
    expect(stateStep(profile("Oakland", "Alameda", { naics: "493130" }), key)).toBeUndefined();
    expect(stateStep(profile("Oakland", "Alameda", { industry: "restaurant" }), key)).toBeUndefined();
  });
});
