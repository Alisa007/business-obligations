import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";

const cases = [
  ["Clayton", "Contra Costa"],
  ["Dorris", "Siskiyou"],
  ["Loyalton", "Sierra"],
  ["Nevada City", "Nevada"],
  ["Orland", "Glenn"],
  ["Seaside", "Monterey"],
  ["Tulelake", "Siskiyou"],
  ["Wasco", "Kern"],
  ["Wheatland", "Yuba"],
  ["Wildomar", "Riverside"],
] as const;
const p = (city: string, county: string, inUnincorporatedArea?: boolean): BusinessProfile => ({
  state: "CA",
  city,
  county,
  inUnincorporatedArea,
  entityType: "llc",
});
const plan = (profile: BusinessProfile) => evaluate(profile, { asOf: "2026-12-11" }).items;
const lic = (profile: BusinessProfile) =>
  plan(profile).find((it) => it.ruleId === "local.seeded-city" && it.obligationType === "business_license");

describe("California city business-license obligations and renewals", () => {
  it.each(cases)("uses a verified local rule for %s", (city, county) => {
    const profile = p(city, county);
    expect(lic(profile)).toMatchObject({
      jurisdiction: "city",
      provenance: {
        checkedOn: expect.toSatisfy(
          (on: string) => on >= (["Orland", "Wheatland"].includes(city) ? "2026-12-11" : "2026-12-10"),
        ),
      },
    });
    expect(lic(profile)?.kind).not.toBe("prompt");
    expect(
      plan(profile).some((it) => it.ruleId === "local.business-license" && it.jurisdiction === "city"),
    ).toBe(false);
    expect(lic(p(city, county, true))).toBeUndefined();
  });

  it("checks site approvals before Wasco and Wheatland issue a license", () => {
    expect(lic(p("Wasco", "Kern"))?.description).toContain("Planning and Occupancy sign-off");
    expect(lic(p("Wheatland", "Yuba"))?.description).toContain("zoning compliance");
  });

  it("distinguishes ordinary Seaside renewal filing from payment without assuming a specialty date", () => {
    const profile = p("Seaside", "Monterey");
    const item = lic(profile);
    expect(item?.description).toContain("Renew by July 31");
    expect(item?.description).toContain("August 31 or 30 days after the tax statement, whichever is later");
    expect(item?.description).toContain("The city notice lists August 30");
    expect(
      buildCalendar(profile, { from: "2027-01-01", to: "2027-12-31" }).events.some(
        (event) => event.title === item?.title,
      ),
    ).toBe(false);
  });

  it("recognizes Nevada City's distinct license periods without inventing a date", () => {
    const item = lic(p("Nevada City", "Nevada"));
    expect(item?.description).toContain("one-year and three-year");
    expect(item?.description).toContain("first day of the new license period");
    expect(item?.nextDue).toBeUndefined();
  });
});
