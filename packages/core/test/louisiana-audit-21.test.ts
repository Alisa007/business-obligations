import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";

const kenner: BusinessProfile = {
  entityType: "llc",
  state: "LA",
  city: "Kenner",
  county: "Jefferson Parish",
  zip: "70062",
};
const metairie = { ...kenner, city: "Metairie", zip: "70001" };
const asOf = "2026-12-09";
const items = (p: BusinessProfile, date = asOf) => evaluate(p, { asOf: date }).items;
const tax = (p: BusinessProfile, date = asOf) =>
  items(p, date).filter((i) => i.ruleId === "state.entity-tax");
const has = (p: BusinessProfile, title: string) => items(p).find((i) => i.title === title);
const cal = (p: BusinessProfile) => buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events;

describe("Louisiana entity returns", () => {
  it("shows CIT-620 for C-corporations without misclassifying a disregarded LLC", () => {
    const i = tax({ ...kenner, entityType: "c_corp" })[0];
    expect(i?.formId).toBe("CIT-620");
    expect(i?.description).toContain("5.5%");
    expect(i?.description).toContain("$1,000");
    expect(i?.deadline).toContain("fifth month");
    expect(i?.nextDue).toBeUndefined();
    expect(tax(kenner)).toHaveLength(0);
  });

  it("switches S corporations to informational flow-through reporting in 2026", () => {
    const p = { ...kenner, entityType: "s_corp" as const };
    expect(tax(p, "2025-12-31")[0]?.formId).toBe("CIT-620");
    expect(tax(p, "2026-01-01")[0]?.formId).toBe("CIT-620Si");
    expect(tax(p)[0]?.description).toContain("optional composite filing");
  });

  it("shows IT-565 and flags composite reporting without asserting every partnership owes tax", () => {
    const p = { ...kenner, entityType: "partnership" as const, ownerCount: 2 };
    const i = tax(p)[0];
    expect(i?.formId).toBe("IT-565");
    expect(i?.description).toContain("Form R-6922");
    expect(i?.description).toContain("does not pay corporate income tax");
    expect(i?.nextDue).toBeUndefined();
  });
});

describe("Jefferson Parish and Kenner", () => {
  it("uses the Sheriff and assigned filing period rather than a monthly parish sales tax calendar", () => {
    const p = { ...kenner, sellsTaxableGoods: true };
    const title = "File the Jefferson Parish sales and use tax return";
    const i = has(p, title);
    expect(i?.authority).toBe("Jefferson Parish Sheriff and Tax Collector");
    expect(i?.description).toContain("first day after the period");
    expect(i?.description).toContain("after the 20th");
    expect(cal(p).some((e) => e.title === title)).toBe(false);
  });

  it("checks parish occupational tax only outside recognized municipalities", () => {
    const title = "Check Jefferson Parish occupational licensing for an unincorporated business location";
    const i = has(metairie, title);
    expect(i?.kind).toBe("prompt");
    expect(i?.description).toContain("due January 1 and delinquent March 1");
    expect(has(kenner, title)).toBeUndefined();
    expect(items(metairie).some((i) => i.ruleId === "local.business-license")).toBe(false);
  });

  it("routes lodging licenses by address and distinguishes zoning, start and annual renewal", () => {
    const title = "Confirm Jefferson Parish lodging zoning and license before operating";
    const i = has({ ...metairie, activities: ["short_term_rental"] }, title);
    expect(i?.kind).toBe("prompt");
    expect(i?.description).toContain("$750");
    expect(i?.description).toContain("November 1");
    expect(has({ ...kenner, activities: ["short_term_rental"] }, title)).toBeUndefined();
    expect(has(metairie, title)).toBeUndefined();
  });

  it("routes Kenner business licensing to the city rather than the Secretary of State", () => {
    const i = has(kenner, "Obtain a Kenner occupational business license before opening");
    expect(i?.authority).toBe("City of Kenner Office of Occupational Licenses");
    expect(i?.url).toContain("https://www.kenner.la.us/201/Occupational-Business-Licenses");
    expect(has(kenner, "Renew your Kenner occupational business license")?.deadline).toBe(
      "January 1; becomes delinquent March 1",
    );
    expect(items(kenner).some((i) => i.ruleId === "local.business-license")).toBe(false);
  });

  it("separates the Louisiana hotel return from the Sheriff's bank-specific occupancy returns", () => {
    const p = { ...kenner, activities: ["lodging"] };
    const stateTax = has(
      p,
      "File the Louisiana hotel/motel sales and room tax return for Jefferson Parish properties",
    );
    const localTax = has(p, "Check the separate Jefferson Parish occupancy tax return");
    expect(stateTax?.authority).toBe("Louisiana Department of Revenue");
    expect(stateTax?.description).toContain("next business day");
    expect(localTax?.authority).toBe("Jefferson Parish Sheriff and Tax Collector");
    expect(localTax?.description).toContain("Eastbank (3%) and Westbank (2%)");
    expect(localTax?.nextDue).toBeUndefined();
    expect(has(kenner, "Check the separate Jefferson Parish occupancy tax return")).toBeUndefined();
  });
});

describe("Louisiana industry guidance", () => {
  it("uses the state retail food permit and state food safety credential", () => {
    const p = { ...kenner, industry: "restaurant" as const };
    expect(has(p, "Obtain the Louisiana retail food permit before opening")).toMatchObject({
      authority: "Louisiana Department of Health",
      jurisdiction: "state",
    });
    expect(has(p, "Post the Louisiana food safety manager certificate when required")?.cost).toMatchObject({
      amount: 25,
    });
    expect(items(p).some((i) => i.title === "Obtain food service establishment / health permit")).toBe(false);
  });

  it("uses the August 2026 contractor rules instead of a guessed biennial Louisiana renewal", () => {
    const p = { ...kenner, industry: "construction" as const };
    const i = has(p, "Check current Louisiana contractor classifications and insurance");
    expect(i?.kind).toBe("prompt");
    expect(i?.description).toContain("$7,500");
    expect(i?.description).toContain("$500,000");
    expect(i?.nextDue).toBeUndefined();
    expect(
      items(p, "2026-07-31").some(
        (i) => i.title === "Check current Louisiana contractor classifications and insurance",
      ),
    ).toBe(false);
  });
});
