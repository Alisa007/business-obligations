import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const year = { from: "2027-01-01", to: "2027-12-31" };
const byTitle = (p: BusinessProfile, title: string) => evaluate(p).items.find((r) => r.title === title);

describe("2027 lodging and business-license transitions (batch 237)", () => {
  it.each([
    ["Los Alamitos", "Orange", "Check and file Los Alamitos’s hotel lodging tax return", "April 1, 2027"],
    ["Westminster", "Orange", "Check Westminster’s hotel lodging tax reporting period", "January 1, 2027"],
    ["Point Arena", "Mendocino", "Check Point Arena’s city lodging cycle by operator type", "April 1, 2027"],
    ["Orange", "Orange", "File the City of Orange’s monthly lodging tax return", "11 or more accommodations"],
  ])("explains the transition without changing filing scope in %s", (city, county, title, snippet) => {
    const p: BusinessProfile = { state: "CA", city, county, entityType: "llc", activities: ["hotel"] };
    const item = byTitle(p, title);
    expect(item).toMatchObject({ jurisdiction: "city", obligationType: "lodging_tax" });
    expect(item?.description).toContain(snippet);
    expect(localizeText(item!.description, es)).not.toBe(item!.description);
    expect(byTitle({ ...p, activities: ["retail"] }, title)).toBeUndefined();
  });

  it.each([
    ["San Bruno", "San Mateo", "Get and renew a San Bruno business tax certificate", "normal 2027 renewal"],
    ["Albany", "Alameda", "Obtain and renew an Albany business license", "gross-receipts schedule"],
  ])("keeps the existing renewal and explains the tax change in %s", (city, county, title, snippet) => {
    const p: BusinessProfile = { state: "CA", city, county, entityType: "llc" };
    const item = byTitle(p, title);
    expect(item?.description).toContain(snippet);
    expect(item?.description).toContain(city === "San Bruno" ? "July 1" : "January 31");
    expect(localizeText(item!.description, es)).not.toBe(item!.description);
  });

  it("covers short-term lodging in Alhambra without implying rental permission", () => {
    const p: BusinessProfile = {
      state: "CA",
      county: "Los Angeles",
      city: "Alhambra",
      entityType: "llc",
      activities: ["short-term-rental"],
    };
    const title = "Check and file Alhambra’s hotel lodging tax return";
    expect(byTitle(p, title)?.description).toContain("does not authorize");
    expect(byTitle(p, title)?.description).toContain("30 days or less");
    expect(byTitle({ ...p, activities: ["retail"] }, title)).toBeUndefined();
  });

  it("does not confuse the Simi Valley return with the short-term rental permit report", () => {
    const p: BusinessProfile = {
      state: "CA",
      county: "Ventura",
      city: "Simi Valley",
      entityType: "llc",
      activities: ["short-term-rental"],
    };
    const title = "File Simi Valley’s city lodging tax return";
    const permit = "Check Simi Valley’s separate quarterly short-term rental permit report";
    expect(byTitle(p, permit)?.description).toContain("15th");
    expect(byTitle(p, title)?.url).toContain("https://simivalley.hdlgov.com/Home/Home/TOT");
    expect(byTitle({ ...p, activities: ["hotel"] }, permit)).toBeUndefined();
    expect(
      buildCalendar(p, year)
        .events.filter((r) => r.title === title)
        .map((r) => r.date),
    ).toEqual(["2027-01-31", "2027-04-30", "2027-07-31", "2027-10-31"]);
  });

  it("keeps Madera County filing outside incorporated locations", () => {
    const p: BusinessProfile = {
      state: "CA",
      county: "Madera",
      city: "Madera",
      entityType: "llc",
      activities: ["hotel"],
    };
    const title = "File Madera County lodging tax for an unincorporated location";
    expect(byTitle(p, title)).toBeUndefined();
    const rural = { ...p, inUnincorporatedArea: true };
    expect(byTitle(rural, title)).toMatchObject({ jurisdiction: "county", obligationType: "lodging_tax" });
    expect(byTitle(rural, title)?.description).toContain("unless assigned a shorter period");
    expect(byTitle({ ...rural, activities: ["retail"] }, title)).toBeUndefined();
  });

  it("shows the Oregon state tax and January change only for lodging profiles", () => {
    const p: BusinessProfile = {
      state: "OR",
      city: "Portland",
      county: "Multnomah",
      entityType: "llc",
      activities: ["hotel"],
    };
    const title = "File Oregon’s state transient lodging tax return";
    const item = byTitle(p, title);
    expect(item).toMatchObject({ jurisdiction: "state" });
    expect(item?.description).toContain("2.75%");
    expect(localizeText(item!.description, es)).toContain("2.75 %");
    expect(byTitle({ ...p, activities: ["retail"] }, title)).toBeUndefined();
  });
});
