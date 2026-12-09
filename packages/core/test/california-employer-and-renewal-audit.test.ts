import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-09";
const calendarWindow = { from: "2027-01-01", to: "2027-12-31" };
const profile = (city: string, county: string, extra?: Partial<BusinessProfile>): BusinessProfile => ({
  entityType: "llc",
  state: "CA",
  city,
  county,
  ...extra,
});
const sf = profile("San Francisco", "San Francisco", { employeeCount: 6, annualRevenue: 95_000 });
const inspect = (p: BusinessProfile) => evaluate(p, { asOf });
const month = (p: BusinessProfile) => buildCalendar(p, calendarWindow).events;
const sfEmployerChecks = [
  [/City|city notice.*seven days/, "Fair Chance Ordinance"],
  [/January 1, 2027.*100.*January 1, 2028.*20 to 99/, "Paid Parental Leave supplemental pay"],
  [/six months.*eight hours.*interactive process/, "caregiver schedule accommodation"],
  [/40 retail establishments.*20 covered employees.*two weeks/, "Formula Retail Employee Rights"],
] as const;

describe("California city checklists and calendar dates", () => {
  it("uses July 1, not the first penalty date, for standard Walnut Creek renewal", () => {
    const p = profile("Walnut Creek", "Contra Costa");
    const step = inspect(p).items.find((i) =>
      i.title.includes("Walnut Creek Business License Tax Certificate"),
    );
    expect(step).toMatchObject({
      state: "CA",
      jurisdiction: "city",
      category: "license",
      nextDue: "2027-07-01",
    });
    expect(step?.description).toContain("renewal application and tax are due July 1");
    expect(step?.penalty?.note).toContain("August 1");
    const matches = month(p).filter((event) =>
      event.title.includes("Walnut Creek Business License Tax Certificate"),
    );
    expect(matches.map((event) => event.date)).toEqual(["2027-07-01"]);
    expect(toICS(matches)).toContain("DTSTART;VALUE=DATE:20270701");
  });

  it("preserves the Manteca license but does not choose a billing cycle for the business", () => {
    const p = profile("Manteca", "San Joaquin");
    const step = inspect(p).items.find((i) => i.title.includes("Manteca business license certificate"));
    expect(step).toMatchObject({
      jurisdiction: "city",
      category: "license",
      obligationType: "business_license",
    });
    expect(step?.description).toMatch(
      /annual fees are due July 1; quarterly fees are due January 1, April 1, July 1 and October 1/,
    );
    expect(step?.nextDue).toBeUndefined();
    expect(month(p).some((event) => event.title.includes("Manteca business license certificate"))).toBe(
      false,
    );
  });

  it("separates Berkeley zoning from the tax certificate for commercial and home locations", () => {
    for (const homeBased of [true, false]) {
      const p = profile("Berkeley", "Alameda", { homeBased });
      const data = inspect(p).items;
      const zoning = data.find((i) => i.title.includes("zoning approval for a Berkeley business location"));
      expect(zoning).toMatchObject({
        jurisdiction: "city",
        category: "permit",
        obligationType: "zoning",
        frequency: "once",
      });
      expect(zoning?.description).toMatch(
        /home occupation Zoning Certificate.*a tax certificate does not authorize the use/,
      );
      expect(data.some((i) => i.title.includes("Renew Berkeley business license tax"))).toBe(true);
      if (homeBased) {
        expect(data.find((i) => i.ruleId === "local.home-occupation")?.preemptedBy).toBe(zoning?.id);
      }
    }
    expect(
      inspect(profile("Oakland", "Alameda")).items.some((i) =>
        i.title.includes("Berkeley business location"),
      ),
    ).toBe(false);
  });

  it("does not assign gross-receipts filing dates based on company-wide revenue", () => {
    for (const annualRevenue of [0, 5_000_000, 12_000_000]) {
      const p = { ...sf, annualRevenue };
      const items = inspect(p).items;
      const grossReceipts = items.find((i) => i.title.includes("San Francisco Gross Receipts Tax"));
      expect(grossReceipts).toMatchObject({ jurisdiction: "city", kind: "prompt" });
      expect(grossReceipts?.description).toMatch(
        /combined taxable San Francisco gross receipts.*Residential lessors.*four-unit/,
      );
      expect(grossReceipts?.nextDue).toBeUndefined();
      expect(items.some((item) => item.title.includes("Business Registration Certificate"))).toBe(true);
      expect(toICS(month(p))).not.toMatch(/Gross Receipts Tax/i);
    }
  });
});

describe("California and San Francisco employer coverage", () => {
  it.each(sfEmployerChecks)("uses source-based city qualifiers (%s)", (detail, title) => {
    const step = inspect(sf).items.find((i) => i.jurisdiction === "city" && i.title.includes(title));
    expect(step).toMatchObject({ jurisdiction: "city", kind: "prompt" });
    expect(step?.description).toMatch(detail);
    expect(step?.nextDue).toBeUndefined();
    expect(inspect({ ...sf, employeeCount: 0 }).items.some((i) => i.title.includes(title))).toBe(false);
    expect(
      inspect(profile("Oakland", "Alameda", { employeeCount: 35 })).items.some((i) =>
        i.title.includes(title),
      ),
    ).toBe(false);
    expect(month(sf).some((e) => e.title.includes(title))).toBe(false);
  });

  it("keeps separate statewide Fair Chance Act steps and the city's additional notice", () => {
    const items = inspect(sf).items;
    const state = items.find((i) => i.id.endsWith(":ca.fair-chance-act"));
    expect(state).toMatchObject({
      jurisdiction: "state",
      state: "CA",
      kind: "prompt",
      frequency: "per_event",
    });
    expect(state?.description).toMatch(/five employees.*conditional offer.*individualized assessment/);
    expect(items.find((i) => i.title.includes("Fair Chance Ordinance"))?.description).toContain("seven days");
  });

  it("does not confuse CFRA job protection with FMLA or California wage replacement", () => {
    const p = { ...sf, city: "Berkeley", county: "Alameda" };
    const step = inspect(p).items.find((i) => i.id.endsWith(":ca.family-rights-act"));
    expect(step).toMatchObject({ jurisdiction: "state", state: "CA", kind: "prompt" });
    expect(step?.description).toMatch(
      /five employees.*12 workweeks.*1,250 hours.*separately from federal FMLA/,
    );
    expect(
      inspect({ ...p, employeeCount: 0 }).items.some((i) => i.id.endsWith(":ca.family-rights-act")),
    ).toBe(false);
    const crossState = inspect(
      profile("Austin", "Travis", { state: "TX", multistate: [{ state: "CA", employeeCount: 1 }] }),
    ).items;
    expect(crossState.find((i) => i.id.endsWith(":ca.family-rights-act"))?.state).toBe("CA");
    expect(crossState.find((i) => i.id.endsWith(":ca.fair-chance-act"))?.state).toBe("CA");
  });

  it("localizes city and statewide guidance for the Spanish checklist", () => {
    const translated = localize(inspect(sf), es);
    expect(translated.items.find((i) => i.id.endsWith(":ca.family-rights-act"))?.title).toContain(
      "Ley de Derechos de la Familia de California",
    );
    expect(
      translated.items.find((i) => i.title.includes("licencia parental de San Francisco"))?.description,
    ).toContain("el 1 de enero de 2028");
  });
});
