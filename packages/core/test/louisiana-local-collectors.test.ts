import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const sh: BusinessProfile = {
  state: "LA",
  city: "Shreveport",
  county: "Caddo",
  zip: "71101",
  entityType: "llc",
};
const bo = { ...sh, city: "Bossier City", county: "Bossier", zip: "71111" };
const mo = { ...sh, city: "Monroe", county: "Ouachita", zip: "71201" };
const ax = { ...sh, city: "Alexandria", county: "Rapides", zip: "71301" };
const rural = { ...sh, city: "Keithville", zip: "71047" };
const asOf = "2026-12-10";
const rows = (p: BusinessProfile) => evaluate(p, { asOf }).items;
const title = (p: BusinessProfile, pattern: RegExp) => rows(p).find((x) => pattern.test(x.title));

describe("Louisiana local collectors and permits", () => {
  it.each([
    [bo, "Bossier", "Bossier City-Parish Sales and Use Tax Division"],
    [mo, "Ouachita", "City of Monroe Tax and Revenue Division"],
    [ax, "Rapides", "Rapides Parish Sales and Use Tax Department"],
  ] as const)("uses the %s collector without inventing the filing frequency", (p, parish, authority) => {
    const id = `${parish} Parish Sales and Use Tax Return`;
    const direct = { ...p, sellsTaxableGoods: true };
    const items = rows(direct);
    expect(items.find((x) => x.formId === id)).toMatchObject({ authority, frequency: "ongoing" });
    expect(items.find((x) => x.formId === id)?.nextDue).toBeUndefined();
    expect(rows(p).some((x) => x.formId === id)).toBe(false);
    expect(rows({ ...direct, activities: ["marketplace_only"] }).some((x) => x.formId === id)).toBe(false);
    const events = buildCalendar(direct, { from: asOf, to: "2027-12-31" }).events;
    expect(events.some((e) => e.title === items.find((x) => x.formId === id)?.title)).toBe(false);
  });

  it("routes Bossier parish tax to the same collector outside Bossier City", () => {
    const p = { ...bo, city: "Benton", zip: "71006", activities: ["taxable_rentals"] };
    expect(title(p, /Bossier Parish sales and use/)).toBeDefined();
    expect(title(p, /Obtain a Bossier City occupational/)).toBeUndefined();
  });

  it("surfaces the Caddo parish license only as an address-specific check", () => {
    const item = title(rural, /occupational licensing for an unincorporated Caddo/);
    expect(item?.description).toMatch(/30-day.*December 31.*October 1.*March 1/);
    expect(item?.nextDue).toBeUndefined();
    expect(title(sh, /occupational licensing for an unincorporated Caddo/)).toBeUndefined();
    expect(title(bo, /occupational licensing for an unincorporated Caddo/)).toBeUndefined();
  });

  it("does not assume every Caddo home business is in the MPC district", () => {
    const item = title({ ...rural, homeBased: true }, /MPC certificate of occupancy for an unincorporated/);
    expect(item?.description).toMatch(/within the Metropolitan Planning Commission boundary.*home business/);
    expect(title(sh, /MPC certificate of occupancy for an unincorporated/)).toBeUndefined();
  });

  it("applies the Shreveport vendor task only when there is mobile food activity", () => {
    expect(title(sh, /Shreveport food truck/)).toBeUndefined();
    expect(title({ ...sh, naics: "722330" }, /Shreveport food truck/)?.description).toMatch(
      /\$200.*annual renewal/,
    );
    expect(title({ ...rural, activities: ["food_truck"] }, /Shreveport food truck/)).toBeUndefined();
  });

  it("shows Monroe's own inspection portal rather than the generic commercial task", () => {
    const item = title(mo, /Monroe Inspection Approval Certificate/);
    expect(item?.url).toContain("https://monroela.us/departments/engineering/planning-zoning/");
    expect(rows(mo).some((x) => x.ruleId === "local.certificate-of-occupancy" && !x.preemptedBy)).toBe(false);
  });

  it("replaces the Alexandria generic city license and explains both premises approvals", () => {
    expect(title(ax, /Alexandria occupational license/)?.authority).toContain("Rapides Parish");
    expect(rows(ax).some((x) => x.ruleId === "local.business-license" && !x.preemptedBy)).toBe(false);
    const p = { ...ax, homeBased: true };
    const item = title(p, /Alexandria zoning and required occupancy/);
    expect(item?.description).toMatch(/Zoning Compliance.*Occupancy.*Home businesses/);
    expect(rows(p).some((x) => x.ruleId === "local.home-occupation" && !x.preemptedBy)).toBe(false);
    const localized = localize(evaluate(p, { asOf }), es).items.find((x) => x.id === item?.id);
    expect(localized?.title).toContain("zonificación");
  });

  it("separates local Bossier approval, employee cards and state alcohol approval", () => {
    const alcohol = /Bossier City local alcohol approval/;
    expect(title(bo, alcohol)).toBeUndefined();
    expect(title({ ...bo, activities: ["alcohol_sales"] }, alcohol)?.description).toMatch(
      /Louisiana ATC.*ABO card/,
    );
    expect(title({ ...bo, city: "Benton", zip: "71006", naics: "722410" }, alcohol)).toBeUndefined();
  });
});
