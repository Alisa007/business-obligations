import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const baton: BusinessProfile = {
  state: "LA",
  city: "Baton Rouge",
  county: "East Baton Rouge",
  zip: "70802",
  entityType: "llc",
};
const george = { ...baton, city: "St. George", zip: "70817" };
const lake = { ...baton, city: "Lake Charles", county: "Calcasieu", zip: "70601" };
const asOf = "2026-12-09";
const items = (p: BusinessProfile) => evaluate(p, { asOf }).items;
const find = (p: BusinessProfile, title: string) => items(p).find((i) => i.title === title);
const form = (p: BusinessProfile, f: string) => items(p).find((i) => i.formId === f);
const cal = (p: BusinessProfile) => buildCalendar(p, { from: "2027-01-01", to: "2027-03-31" }).events;

describe("East Baton Rouge", () => {
  it("separates the initial city license from the annual tax and keeps the registration fee bands", () => {
    const start = find(baton, "Obtain the Baton Rouge occupational license before doing business");
    const renew = find(baton, "Renew Baton Rouge occupational license");
    expect(start?.description).toMatch(/\$50.*January through June.*\$25/);
    expect(start?.nextDue).toBeUndefined();
    expect(renew?.nextDue).toBe("2027-01-01");
  });

  it("routes occupancy to the city, distinguishing tenant change, use classification and cleanup access", () => {
    const title = "Check the Baton Rouge permit for your commercial occupancy";
    const occ = find(baton, title);
    expect(occ?.authority).toBe("Baton Rouge Permit and Inspection Division");
    expect(occ?.description).toContain("does not authorize a tenant");
    expect(occ?.description).toContain("change-of-classification or remodel");
    expect(find({ ...baton, homeBased: true }, title)).toBeUndefined();
    expect(items(baton).some((i) => i.ruleId === "local.certificate-of-occupancy" && !i.preemptedBy)).toBe(
      false,
    );
  });

  it("selects the local alcohol process without treating it as a state-only license", () => {
    const title = "Apply for the Baton Rouge local alcoholic beverage license";
    expect(find(baton, title)).toBeUndefined();
    const p = { ...baton, industry: "alcohol" as const, alcoholActivity: "retail" as const };
    const local = find(p, title);
    expect(local?.description).toContain("Louisiana ATC");
    expect(local?.authority).toBe("Baton Rouge Office of Alcoholic Beverage Control");
    expect(find({ ...lake, industry: "alcohol", alcoholActivity: "retail" }, title)).toBeUndefined();
  });

  it("uses the actual parish collector and current report without a false monthly calendar", () => {
    const p = { ...baton, sellsTaxableGoods: true };
    const sales = form(p, "East Baton Rouge Sales and Use Tax Report");
    expect(sales?.authority).toContain("Revenue Division");
    expect(sales?.description).toContain("LSU Athletic Subdistrict");
    expect(sales?.nextDue).toBeUndefined();
    expect(cal(p).some((e) => e.title === sales?.title)).toBe(false);
    expect(
      form({ ...p, activities: ["marketplace_only"] }, "East Baton Rouge Sales and Use Tax Report"),
    ).toBeUndefined();
  });

  it("uses the physically scoped parish lodging tax instead of the ordinary sales return", () => {
    const p = { ...baton, naics: "721110" };
    const lodging = form(p, "East Baton Rouge Hotel/Motel Tax Report");
    expect(lodging?.frequency).toBe("monthly");
    expect(lodging?.description).toContain("property address");
    expect(lodging?.description).toContain("next business day");
    expect(form(baton, "East Baton Rouge Hotel/Motel Tax Report")).toBeUndefined();
    expect(form(p, "East Baton Rouge Sales and Use Tax Report")).toBeUndefined();
    expect(cal(p).some((e) => e.title === lodging?.title)).toBe(false);
  });
});

describe("St. George", () => {
  it("uses the physical city limit, not the Baton Rouge postal name, for the local license", () => {
    const title = "Obtain a St. George occupational license for a location inside city limits";
    const local = find(george, title);
    expect(local?.authority).toBe("City of St. George Finance Department");
    expect(local?.description).toContain("ZIP code alone");
    expect(local?.description).toContain("renewed before March 1");
    expect(find({ ...george, city: "Baton Rouge" }, title)).toBeUndefined();
  });

  it("directs occupancy changes to the St. George Building Department", () => {
    const title = "Check St. George occupancy and building approval before use";
    const occ = find(george, title);
    expect(occ?.description).toContain("Fire Marshal");
    expect(occ?.url).toContain("https://stgeorgela.gov/apply-for-a-permit/");
    expect(find({ ...george, homeBased: true }, title)).toBeUndefined();
  });
});

describe("Lake Charles and Calcasieu", () => {
  it("replaces the uncertain Secretary of State link with the real city license", () => {
    const title = "Obtain the Lake Charles occupational license";
    const i = find(lake, title);
    expect(i?.url).toContain("https://www.cityoflakecharles.com/189/Occupational-License-Tax");
    expect(items(lake).some((v) => v.ruleId === "local.business-license" && !v.preemptedBy)).toBe(false);
  });

  it("differentiates same-use vacancy periods and translations in the local occupancy decision", () => {
    const title = "Check Lake Charles zoning and occupancy for the proposed premises";
    const i = find(lake, title);
    expect(i?.description).toContain("over a year");
    expect(i?.description).toContain("six months to one year with zoning approval");
    const translated = localize(evaluate(lake, { asOf }), es).items.find((x) => x.id === i?.id);
    expect(translated?.description).toContain("más de un año");
  });

  it("adds the verified school board sales and use tax return without assuming a filing frequency", () => {
    const p = { ...lake, activities: ["taxable_use_purchases"] };
    const sales = form(p, "Calcasieu Parish Sales and Use Tax Return");
    expect(sales?.authority).toBe("Calcasieu Parish School Board Sales and Use Tax Department");
    expect(sales?.description).toContain("assigned filing period");
    expect(form(baton, "Calcasieu Parish Sales and Use Tax Return")).toBeUndefined();
    expect(sales?.nextDue).toBeUndefined();
    expect(cal(p).some((e) => e.title === sales?.title)).toBe(false);
  });
});
