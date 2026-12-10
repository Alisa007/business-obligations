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
const la = { ...sh, city: "Lafayette", county: "Lafayette", zip: "70501" };
const asOf = "2026-12-09";
const items = (p: BusinessProfile) => evaluate(p, { asOf }).items;
const find = (p: BusinessProfile, title: string) => items(p).find((i) => i.title === title);
const form = (p: BusinessProfile, id: string) => items(p).find((i) => i.formId === id);
const cal = (p: BusinessProfile, year = "2027") =>
  buildCalendar(p, { from: `${year}-01-01`, to: `${year}-03-31` }).events;
const onsite = "local.certificate-of-occupancy";
const home = "local.home-occupation";

describe("Shreveport and Caddo Parish", () => {
  it("replaces the inaccurate universal initial fee and anniversary renewal", () => {
    const initial = find(sh, "Obtain the Shreveport occupational license before opening");
    expect(initial?.description).toMatch(/30-day.*\$50.*\$25/);
    expect(initial?.description).toContain("except for professional classifications");
    expect(initial?.description).toContain("manufacturers");
    const renewal = find(sh, "Renew the Shreveport occupational license tax");
    expect(renewal?.nextDue).toBe("2027-02-28");
    expect(cal(sh).some((e) => e.title === renewal?.title)).toBe(true);
  });

  it("uses the MPC certificate for commercial and home-based businesses without duplicate generic permits", () => {
    const title = "Obtain the Shreveport certificate of occupancy before licensing";
    expect(find(sh, title)?.description).toMatch(/\$125.*\$75/);
    expect(find({ ...sh, homeBased: true }, title)?.url).toContain(
      "https://www.shreveportcaddompc.com/about-us/services/applications/home-based-business",
    );
    expect(items(sh).some((i) => i.ruleId === onsite && !i.preemptedBy)).toBe(false);
    expect(items({ ...sh, homeBased: true }).some((i) => i.ruleId === home && !i.preemptedBy)).toBe(false);
  });

  it("distinguishes the Shreveport establishment permit from employee cards", () => {
    const title = "Obtain the Shreveport local alcohol permit and applicable employee cards";
    expect(find(sh, title)).toBeUndefined();
    expect(find({ ...sh, naics: "722410" }, title)?.description).toMatch(/Louisiana ATC.*local ABO card/);
    expect(find({ ...bo, naics: "722410" }, title)).toBeUndefined();
  });

  it("uses the Caddo-Shreveport Commission and does not invent monthly dates", () => {
    const p = { ...sh, sellsTaxableGoods: true };
    const tax = form(p, "Caddo Parish Sales and Use Tax Return");
    expect(tax?.authority).toBe("Caddo-Shreveport Sales and Use Tax Commission");
    expect(tax?.description).toContain("nominal due date");
    expect(tax?.nextDue).toBeUndefined();
    expect(cal(p).some((e) => e.title === tax?.title)).toBe(false);
    expect(
      form({ ...p, activities: ["marketplace_only"] }, "Caddo Parish Sales and Use Tax Return"),
    ).toBeUndefined();
  });
});

describe("Bossier City and Monroe", () => {
  it("routes Bossier license applications to city tax, including the scope and annual expiration", () => {
    const initial = find(bo, "Obtain a Bossier City occupational license");
    expect(initial?.authority).toBe("Bossier City Tax Department License Division");
    expect(initial?.description).toContain("Benton, Haughton or Plain Dealing");
    expect(find(bo, "Renew the Bossier City occupational license tax")?.description).toMatch(
      /December 31.*March 1/,
    );
    expect(
      find({ ...bo, city: "Benton", zip: "71006" }, "Obtain a Bossier City occupational license"),
    ).toBeUndefined();
  });

  it("lists the actual Bossier City commercial or home certificate before city licensing", () => {
    const title = "Obtain the Bossier City certificate of occupancy before licensing";
    expect(find(bo, title)?.authority).toBe("Bossier City-Parish Metropolitan Planning Commission");
    expect(find({ ...bo, homeBased: true }, title)?.description).toContain("home-based certificates");
    expect(items({ ...bo, homeBased: true }).some((i) => i.ruleId === home && !i.preemptedBy)).toBe(false);
  });

  it("uses Monroe's inspection and license sequence and actual February renewal", () => {
    const i = find(mo, "Obtain a Monroe occupational license before opening");
    expect(i?.description).toMatch(/Inspection Approval Certificate.*Monroe Taxation and Revenue/);
    const renew = find(mo, "Renew the Monroe occupational license");
    expect(renew?.nextDue).toBe("2027-02-28");
    expect(cal(mo, "2028").some((e) => e.title === renew?.title && e.date === "2028-02-29")).toBe(true);
  });
});

describe("Lafayette", () => {
  it("directs local sales tax to the school system and the current form, not an assumed monthly schedule", () => {
    const p = { ...la, activities: ["taxable_services"] };
    const i = form(p, "Lafayette Parish Sales and Use Tax Return");
    expect(i?.authority).toBe("Lafayette Parish School System Sales Tax Division");
    expect(i?.description).toContain("May 2026");
    expect(i?.nextDue).toBeUndefined();
    expect(cal(p).some((e) => e.title === i?.title)).toBe(false);
    expect(
      form({ ...mo, sellsTaxableGoods: true }, "Lafayette Parish Sales and Use Tax Return"),
    ).toBeUndefined();
  });

  it("distinguishes the occupancy certificate from a construction permit and localizes it", () => {
    const i = find(la, "Check Lafayette zoning and the certificate of occupancy");
    expect(i?.description).toContain("without construction does not call for a building permit");
    const translated = localize(evaluate(la, { asOf }), es).items.find((x) => x.id === i?.id);
    expect(translated?.description).toContain("sin obras");
    expect(items(la).some((x) => x.ruleId === onsite && !x.preemptedBy)).toBe(false);
  });

  it("uses the Lafayette local alcohol filing for the covered jurisdiction", () => {
    const title = "Obtain the Lafayette local alcoholic beverage permit";
    const profile = { ...la, activities: ["alcohol_sales"] };
    expect(find(profile, title)?.description).toMatch(/unincorporated Lafayette Parish.*\$250/);
    expect(find(profile, title)?.description).toContain("local bar cards");
    expect(find({ ...profile, city: "Carencro", zip: "70520" }, title)).toBeUndefined();
    expect(find(la, title)).toBeUndefined();
  });
});
