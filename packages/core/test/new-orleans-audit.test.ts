import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const orleans: BusinessProfile = {
  entityType: "llc",
  state: "LA",
  county: "Orleans",
  city: "New Orleans",
  zip: "70112",
};
const asOf = "2026-12-09";
const items = (profile = orleans) => evaluate(profile, { asOf }).items;
const find = (profile: BusinessProfile, title: string) => items(profile).find((i) => i.title === title);
const byForm = (profile: BusinessProfile, form: string) => items(profile).find((i) => i.formId === form);
const calendar = (profile: BusinessProfile) =>
  buildCalendar(profile, { from: "2027-01-01", to: "2027-03-31" }).events;

describe("New Orleans local approvals and tax returns", () => {
  it("separates the startup occupational license from the annual renewal tax", () => {
    const initial = find(orleans, "Obtain a New Orleans occupational license before opening");
    expect(initial?.nextDue).toBeUndefined();
    expect(initial?.description).toContain("40 days");
    const renewal = byForm(orleans, "8030");
    expect(renewal?.nextDue).toBe("2027-01-01");
    expect(renewal?.deadline).toContain("delinquent March 1");
    expect(items().some((i) => i.ruleId === "local.business-license" && !i.preemptedBy)).toBe(false);
  });

  it("points to the city's certificate of occupancy and distinguishes inspection from a new certificate", () => {
    const title = "Verify New Orleans commercial occupancy before opening";
    const result = find(orleans, title);
    expect(result?.url?.[0]).toBe("https://nola.gov/certificate-of-occupancy-no-work/");
    expect(result?.description).toContain("when the use or occupant changes");
    expect(find({ ...orleans, homeBased: true }, title)).toBeUndefined();
    expect(items().some((i) => i.ruleId === "local.certificate-of-occupancy" && !i.preemptedBy)).toBe(false);
  });

  it("names the form, city collector, and monthly schedule for local taxable sales", () => {
    const p = { ...orleans, sellsTaxableGoods: true };
    expect(byForm(p, "8071")?.authority).toBe("City of New Orleans Bureau of Revenue");
    expect(byForm(p, "8071")?.nextDue).toBeUndefined();
    expect(byForm({ ...orleans, activities: ["taxable_services"] }, "8071")).toBeDefined();
    expect(byForm(p, "8071")?.deadline).toContain("Assigned period");
    expect(byForm({ ...p, activities: ["marketplace_only"] }, "8071")).toBeUndefined();
    expect(byForm(orleans, "8071")).toBeUndefined();
  });

  it("never assumes the address is in an economic development district", () => {
    const p = { ...orleans, sellsTaxableGoods: true };
    const title = "Check additional New Orleans sales tax for your district address";
    expect(find(p, title)).toMatchObject({ kind: "prompt" });
    expect(find(p, title)?.description).toMatch(/8000-R.*8000-G/);
    expect(calendar(p).some((e) => e.title === title)).toBe(false);
  });

  it("keeps the city hotel Form 8010 separate from the state return", () => {
    const p = { ...orleans, naics: "721191" };
    expect(byForm(p, "R-1029DSO")?.authority).toBe("Louisiana Department of Revenue");
    expect(byForm(p, "8010")?.authority).toBe("City of New Orleans Bureau of Revenue");
    expect(byForm(p, "8010")?.description).toContain("one sleeping room");
    expect(byForm(p, "8010 STR-R/C")).toBeUndefined();
  });

  it("does not put the traditional hotel return on a host's short-term rental plan", () => {
    const p = { ...orleans, activities: ["short_term_rental"] };
    expect(byForm(p, "8010")).toBeUndefined();
    expect(byForm(p, "R-1029DSO")).toBeUndefined();
    const str = byForm(p, "8010 STR-R/C");
    expect(str?.nextDue).toBe("2026-12-20");
    expect(str?.description).toContain("collected, reported and filed");
    expect(str?.description).toContain("$20");
    expect(calendar(p).filter((e) => e.title === str?.title)).toHaveLength(3);
  });

  it("requires both short-term rental permits without inventing a renewal date", () => {
    const p = { ...orleans, activities: ["short_term_rental"] };
    const result = find(p, "Secure New Orleans short-term rental owner and operator permits");
    expect(result?.description).toContain("linked to a permitted operator");
    expect(result?.description).toContain("no longer accepts new commercial");
    expect(result?.nextDue).toBeUndefined();
  });

  it("routes a food truck to the mayoralty permit, not a generic local food license", () => {
    const title = "Obtain the New Orleans mobile food truck permit";
    expect(find({ ...orleans, naics: "722330" }, title)?.description).toContain("mayoralty permit");
    expect(find({ ...orleans, industry: "restaurant" }, title)).toBeUndefined();
  });

  it("explains both parts of the pop-up permit without applying them to every restaurant", () => {
    const title = "Check New Orleans food pop-up host and vendor permits";
    const result = find({ ...orleans, activities: ["food_pop_up_vendor"] }, title);
    expect(result?.url).toContain("https://nola.gov/pop-up-host/");
    expect(result?.url).toContain("https://nola.gov/pop-up-vendor/");
    expect(find({ ...orleans, industry: "restaurant" }, title)).toBeUndefined();
  });

  it("shows the city's alcohol license only for relevant businesses and translates it", () => {
    const title = "Obtain the New Orleans alcoholic beverage outlet license";
    expect(find(orleans, title)).toBeUndefined();
    const profile = { ...orleans, naics: "722410" };
    expect(find({ ...orleans, industry: "alcohol", alcoholActivity: "retail" }, title)).toBeDefined();
    const result = find(profile, title);
    expect(result?.description).toContain("Louisiana ATC");
    const spanish = localize(evaluate(profile, { asOf }), es).items.find((i) => i.id === result?.id);
    expect(spanish?.title).toContain("bebidas alcohólicas");
  });

  it("does not bleed the city or parish forms across the parish line", () => {
    const p = {
      ...orleans,
      city: "Kenner",
      county: "Jefferson",
      zip: "70062",
      sellsTaxableGoods: true,
      activities: ["short_term_rental", "food_truck"],
    };
    expect(byForm(p, "8071")).toBeUndefined();
    expect(byForm(p, "8010 STR-R/C")).toBeUndefined();
    expect(items(p).some((i) => i.title.includes("New Orleans"))).toBe(false);
  });
});
