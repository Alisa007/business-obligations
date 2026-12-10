import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const p = (city: string, county: string, info?: Partial<BusinessProfile>): BusinessProfile => ({
  city,
  county,
  state: "CA",
  entityType: "llc",
  ...info,
});
const asOf = { asOf: "2026-12-09" };
const locate = (profile: BusinessProfile, match: RegExp) =>
  evaluate(profile, asOf).items.find((i) => match.test(i.title));
const ics = (profile: BusinessProfile) =>
  toICS(buildCalendar(profile, { from: "2027-01-01", to: "2027-12-31" }).events);

describe("California rental and sales tax data", () => {
  it.each([
    [
      "San Diego",
      "San Diego",
      /Short-Term Residential Occupancy licensing/,
      /less than one month.*two years/,
    ],
    [
      "Los Angeles",
      "Los Angeles",
      /Los Angeles Home-Sharing registration/,
      /30 consecutive days or less.*120 days.*12 months/,
    ],
    [
      "San Francisco",
      "San Francisco",
      /short-term rental host certification/,
      /fewer than 30 nights.*275 nights.*90-night.*two years/,
    ],
  ])("keeps %s short-stay requirements separate and undated", (city, county, label, wording) => {
    const profile = p(city, county, { activities: ["short-term-rental"] });
    const item = locate(profile, label);
    expect(item?.jurisdiction).toBe("city");
    expect(item?.kind).toBe("prompt");
    expect(item?.description).toMatch(wording);
    expect(item?.due).toBeUndefined();
    expect(ics(profile)).not.toContain(item?.title ?? "missing rental requirement");
    expect(locate(p(city, county, { naics: "531110" }), label)).toBeUndefined();
    expect(locate(p(city, county, { naics: "721110" }), label)).toBeUndefined();
    expect(
      locate(p("Pasadena", "Los Angeles", { activities: ["short-term-rental"] }), label),
    ).toBeUndefined();
  });

  it("does not conflate the San Diego residential rental tax with a short-stay license", () => {
    const rent = p("San Diego", "San Diego", { naics: "531110" });
    const tax = locate(rent, /San Diego Rental Unit Business Tax/);
    expect(tax?.description).toMatch(/more than six days.*March 1.*30 days after the bill is mailed/);
    expect(tax?.due).toBeUndefined();
    expect(locate(rent, /Short-Term Residential Occupancy licensing/)).toBeUndefined();
    expect(
      locate(p("San Diego", "San Diego", { naics: "531120" }), /San Diego Rental Unit Business Tax/),
    ).toBeUndefined();
  });

  it("shows CDTFA's assigned schedule and prepayments without silently assigning every seller monthly", () => {
    const profile = p("San Diego", "San Diego", {
      sellsTaxableGoods: true,
      californiaMarketplaceOnly: false,
    });
    const sale = locate(profile, /File sales tax returns/);
    expect(sale?.frequency).toBe("ongoing");
    expect(sale?.description).toMatch(/quarterly-prepayment.*notifies you.*two prepayments.*24th/);
    expect(sale?.due).toBeUndefined();
    expect(ics(profile)).not.toContain("File sales tax returns and remit tax (California)");
    const other = locate(
      p("Reno", "Washoe", { state: "NV", sellsTaxableGoods: true }),
      /File sales tax returns/,
    );
    expect(other?.frequency).toBe("monthly");
  });

  it("requires evidence of nicotine retail before suggesting the separate excise account", () => {
    const tobacco = p("Los Angeles", "Los Angeles", { naics: "459991" });
    const license = locate(tobacco, /California cigarette and tobacco retailer licensing/);
    expect(license?.description).toMatch(/\$450 fee per retail location/);
    expect(locate(tobacco, /electronic cigarette excise tax registration/)).toBeUndefined();
    const vape = p("Los Angeles", "Los Angeles", { activities: ["nicotine-vape-retail"] });
    expect(locate(vape, /California cigarette and tobacco retailer licensing/)).toBeDefined();
    const excise = locate(vape, /electronic cigarette excise tax registration/);
    expect(excise?.description).toMatch(/12\.5%.*calendar quarter/);
    expect(excise?.due).toBeUndefined();
  });

  it("surfaces the conditional qualified purchaser and partial equipment exemption checks independently", () => {
    const base = p("San Diego", "San Diego", { annualRevenue: 200_000 });
    expect(locate(base, /qualified-purchaser use tax/)).toBeUndefined();
    const purchaser = locate(
      { ...base, activities: ["untaxed-business-purchases"] },
      /qualified-purchaser use tax/,
    );
    expect(purchaser?.description).toMatch(/more than \$10,000.*\$100,000 or more.*April 15/);
    expect(purchaser?.due).toBeUndefined();
    const maker = locate({ ...base, naics: "311811" }, /manufacturing equipment partial tax exemption/);
    expect(maker?.description).toMatch(/\$200 million.*CDTFA-230-M.*3\.9375 percentage points/);
    expect(maker?.due).toBeUndefined();
    expect(
      locate({ ...base, naics: "722511" }, /manufacturing equipment partial tax exemption/),
    ).toBeUndefined();
  });

  it("distinguishes the two AB 450 notice triggers from recurring notices", () => {
    const profile = p("Los Angeles", "Los Angeles", { employeeCount: 2 });
    const result = evaluate(profile, asOf);
    const rule = locate(profile, /employee notice deadlines for covered records inspections/);
    expect(rule?.description).toMatch(
      /72 hours after receipt.*separate 72-hour clock.*receip[t].*written results/,
    );
    expect(rule?.due).toBeUndefined();
    expect(ics(profile)).not.toContain(rule?.title ?? "missing records notice");
    expect(
      locate(p("Los Angeles", "Los Angeles"), /employee notice deadlines for covered records inspections/),
    ).toBeUndefined();
    expect(localize(result, es).items.find((item) => item.id === rule?.id)?.title).not.toBe(rule?.title);
  });
});
