import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const n: BusinessProfile = {
  state: "LA",
  city: "Natchitoches",
  county: "Natchitoches",
  zip: "71457",
  entityType: "llc",
};
const p = { ...n, city: "Pineville", county: "Rapides", zip: "71360" };
const t = { ...n, city: "Thibodaux", county: "Lafourche", zip: "70301" };
const a = { ...n, city: "Alexandria", county: "Rapides", zip: "71301" };
const asOf = "2026-12-10";
const rows = (profile: BusinessProfile) => evaluate(profile, { asOf }).items;
const item = (profile: BusinessProfile, re: RegExp) => rows(profile).find((x) => re.test(x.title));

describe("Louisiana parish sales and city licensing", () => {
  it.each([
    [n, "Natchitoches", "Natchitoches Parish Tax Commission"],
    [t, "Lafourche", "Lafourche Parish School Board Sales and Use Tax Department"],
  ] as const)("routes parish tax by registration and assigned period", (place, parish, authority) => {
    const sales = new RegExp(`${parish} Parish sales and use`);
    const taxable = { ...place, sellsTaxableGoods: true };
    expect(item(taxable, sales)?.authority).toBe(authority);
    expect(item(taxable, sales)?.nextDue).toBeUndefined();
    expect(item({ ...taxable, activities: ["marketplace_only"] }, sales)).toBeUndefined();
    expect(item(place, sales)).toBeUndefined();
    expect(
      buildCalendar(taxable, { from: asOf, to: "2027-12-31" }).events.some((e) => sales.test(e.title)),
    ).toBe(false);
  });

  it("separates the City of Natchitoches licensing office from occupancy", () => {
    expect(item(n, /Natchitoches occupational license/)?.authority).toBe(
      "Natchitoches Parish Tax Commission",
    );
    expect(item(n, /Natchitoches certificate of occupancy/)?.description).toContain("State Fire Marshal");
    expect(
      item({ ...n, city: "Robeline", zip: "71469" }, /Natchitoches occupational license/),
    ).toBeUndefined();
  });

  it("uses the current Pineville license application instead of an anniversary renewal", () => {
    expect(item(p, /Pineville business license/)?.description).toContain("January 31");
    expect(rows(p).some((x) => x.ruleId === "local.business-license" && !x.preemptedBy)).toBe(false);
  });

  it("scopes the Pineville employee fee to covered employment rather than other city addresses", () => {
    const fee = /Pineville employee license fee/;
    expect(item(p, fee)).toBeUndefined();
    expect(item({ ...p, employeeCount: 3 }, fee)?.description).toMatch(
      /1\.5%.*assigned monthly or quarterly/,
    );
    expect(item({ ...a, employeeCount: 3 }, fee)).toBeUndefined();
  });

  it("includes a separate Pineville net-profit prompt without inventing a due date", () => {
    const i = item(p, /Pineville annual net-profit/);
    expect(i?.formId).toBe("Pineville Net Profit Return");
    expect(i?.kind).toBe("prompt");
    expect(i?.nextDue).toBeUndefined();
  });

  it("directs each Thibodaux step to its own city office", () => {
    expect(item(t, /Thibodaux certificate of occupancy/)?.authority).toContain("Permit and Inspection");
    expect(item(t, /Thibodaux occupational license/)?.authority).toContain("Tax and License");
    expect(rows(t).some((x) => x.ruleId === "local.certificate-of-occupancy" && !x.preemptedBy)).toBe(false);
  });

  it("keeps Alexandria local alcohol separate from state ATC and renders Spanish", () => {
    const alcohol = /Alexandria local alcohol permit/;
    expect(item(a, alcohol)).toBeUndefined();
    const permit = item({ ...a, activities: ["alcohol_sales"] }, alcohol);
    expect(permit?.description).toMatch(/Rapides.*Louisiana ATC.*30-day/);
    const result = localize(evaluate({ ...a, activities: ["alcohol_sales"] }, { asOf }), es);
    expect(result.items.find((x) => x.id === permit?.id)?.title).toContain("permiso local de alcohol");
  });
});
