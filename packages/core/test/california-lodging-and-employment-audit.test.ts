import { describe, expect, it } from "vitest";
import { evaluate, type BusinessProfile } from "../src";
import { localize } from "../src/i18n";
import { es } from "../src/locales/es";

const city = (city: string, county: string, more: Partial<BusinessProfile> = {}): BusinessProfile => ({
  entityType: "sole_proprietorship",
  state: "CA",
  city,
  county,
  ...more,
});
const asOf = { asOf: "2026-12-09" };
const items = (profile: BusinessProfile) => evaluate(profile, asOf).items;
const host = { activities: ["home-sharing"] };

describe("California city lodging audit", () => {
  it("shows Santa Monica's hosted-only permits to hosts, not an unrelated business", () => {
    const santaMonica = city("Santa Monica", "Los Angeles", host);
    const result = items(santaMonica).find((i) => i.title.includes("hosted home-sharing eligibility"));
    expect(result).toMatchObject({ kind: "prompt", jurisdiction: "city" });
    expect(result?.description).toContain("Unhosted vacation rentals are prohibited");
    expect(
      items(city("Santa Monica", "Los Angeles")).some((i) =>
        i.title.includes("hosted home-sharing eligibility"),
      ),
    ).toBe(false);
    expect(
      localize(evaluate(santaMonica, asOf), es).items.some((i) =>
        i.title.includes("compartir vivienda en Santa Mónica"),
      ),
    ).toBe(true);
  });

  it("selects San Diego tax zones and does not apply the lodging tax to ordinary residential leasing", () => {
    const sanDiego = items(city("San Diego", "San Diego", host));
    const result = sanDiego.find((i) => i.title.includes("San Diego transient occupancy tax"));
    expect(result?.description).toContain("11.75%, 12.75% or 13.75%");
    expect(result?.description).toContain("at least 70 rooms");
    expect(result?.description).toContain("last day of the following month");
    expect(
      items(city("San Diego", "San Diego", { naics: "531110" })).some((i) =>
        i.title.includes("San Diego transient occupancy tax"),
      ),
    ).toBe(false);
  });

  it("does not give City of Los Angeles's 25th-day return to another city in Los Angeles County", () => {
    const title = "Check City of Los Angeles transient occupancy tax";
    expect(
      items(city("Los Angeles", "Los Angeles", host)).find((i) => i.title === title)?.description,
    ).toContain("25th of the following month");
    expect(items(city("Santa Monica", "Los Angeles", host)).some((i) => i.title === title)).toBe(false);
  });

  it("separates Pasadena hotel's monthly return from the residential host's quarterly report", () => {
    const h = items(city("Pasadena", "Los Angeles", { naics: "721110" }));
    expect(h.find((i) => i.title.includes("Pasadena’s hotel lodging tax"))?.description).toContain(
      "20th of the following month",
    );
    expect(h.some((i) => i.title.includes("Pasadena quarterly"))).toBe(false);
    const r = items(city("Pasadena", "Los Angeles", host));
    expect(r.some((i) => i.title.includes("Pasadena’s hotel lodging tax"))).toBe(false);
    const report = r.find((i) => i.title.includes("Pasadena quarterly"));
    expect(report?.description).toContain("even with no bookings");
    expect(report?.description).toContain("Airbnb and Vrbo");
    expect(report?.description).toContain("April 20, July 20, October 20 and January 20");
    expect(report?.nextDue).toBeUndefined();
  });

  it("gives San Francisco rental hosts a conditional 571-STR, not a blanket assessment from Form 571-L", () => {
    const result = items(
      city("San Francisco", "San Francisco", { ...host, businessPropertyValueUsd: 500 }),
    ).find((i) => i.formId === "BOE-571-STR");
    expect(result).toMatchObject({ kind: "prompt", jurisdiction: "city" });
    expect(result?.description).toContain("even below $100,000");
    expect(result?.description).toContain("May 7");
    expect(result?.nextDue).toBeUndefined();
    expect(items(city("Oakland", "Alameda", host)).some((i) => i.formId === "BOE-571-STR")).toBe(false);
  });
});

describe("California filing and employer audit", () => {
  const oak = city("Oakland", "Alameda");
  it("keeps Form 568 separate from the payment and does not give it to a corporation", () => {
    const llc = { ...oak, entityType: "llc" } as const;
    const filing = items(llc).find((i) => i.ruleId === "state.ca-llc-return");
    expect(filing).toMatchObject({ kind: "prompt", category: "filing", state: "CA" });
    expect(filing?.description).toContain("if its owner is a pass-through entity");
    expect(filing?.nextDue).toBeUndefined();
    expect(items(llc).find((i) => i.ruleId === "state.ca-franchise-tax")?.description).not.toContain(
      "Form 568",
    );
    expect(
      items({ ...llc, llcTaxClassification: "s_corp" }).some((i) => i.ruleId === "state.ca-llc-return"),
    ).toBe(false);
    expect(items({ ...llc, isFormed: false }).some((i) => i.ruleId === "state.ca-llc-return")).toBe(false);
    expect(
      items({ ...llc, state: "NV", city: "Reno", county: "Washoe", formationState: "CA" }).some(
        (i) => i.ruleId === "state.ca-llc-return",
      ),
    ).toBe(true);
  });

  it("includes job-title and wage records below the job-posting threshold", () => {
    const result = items({ ...oak, employeeCount: 1 }).find((i) => i.title.includes("salary-history"));
    expect(result?.description).toContain("three years after it ends");
    expect(result?.description).toContain("Do not ask applicants");
    expect(items(oak).some((i) => i.title.includes("salary-history"))).toBe(false);
  });

  it("uses the establishment headcount as a WARN signal or explicit event, not a blanket layoff deadline", () => {
    const rule = (p: BusinessProfile) => items(p).find((i) => i.title.includes("California WARN"));
    expect(rule({ ...oak, employeeCount: 74 })).toBeUndefined();
    expect(rule({ ...oak, employeeCount: 75 })?.description).toContain("60 days in advance");
    expect(rule({ ...oak, employeeCount: 20, activities: ["plant-closure"] })?.description).toContain(
      "preceding 12 months",
    );
    expect(rule({ ...oak, employeeCount: 20, activities: ["plant-closure"] })?.nextDue).toBeUndefined();
  });

  it("shows written commission agreements only for the indicated pay practice", () => {
    const title = "Check California written commission agreements";
    expect(items({ ...oak, employeeCount: 1 }).some((i) => i.title === title)).toBe(false);
    expect(
      items({ ...oak, employeeCount: 1, activities: ["commission-pay"] }).find((i) => i.title === title)
        ?.description,
    ).toContain("signed receipt");
  });

  it("does not apply superseded stay-or-pay timing or assign every employer a due date", () => {
    const result = items({ ...oak, employeeCount: 1 }).find((i) => i.title.includes("stay-or-pay"));
    expect(result).toMatchObject({ kind: "prompt" });
    expect(result?.description).toContain("on or after January 1, 2027");
    expect(result?.nextDue).toBeUndefined();
  });
});
