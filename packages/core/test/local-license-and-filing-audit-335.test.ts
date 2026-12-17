import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, toICS, type BusinessProfile } from "../src";

const asOf = "2026-12-17";
const year = { from: "2027-01-01", to: "2027-12-31" };
const ohio = { state: "OH", county: "Knox", city: "Mount Vernon", entityType: "llc" } as const;
const essex = { state: "NY", county: "Essex", city: "Lake Placid", entityType: "llc" } as const;
const countyLicense = (p: BusinessProfile) =>
  evaluate(p, { asOf }).items.find((i) => i.jurisdiction === "county" && /food license/i.test(i.title));

describe("local licensing, lodging and filing audit", () => {
  it.each([
    ["Calcasieu", "Lake Charles", "https://calcasieuassessor.org/Content/Forms/Calcasieu/Lat05.doc?v=16.doc"],
    ["La Salle", "Jena", "https://www.lasalleassessor.com/forms-resources/"],
    ["Lincoln", "Ruston", "https://www.lpassessor.com/Home/LatForms"],
    ["Sabine", "Many", "https://www.sabineassessor.com/Content/PDFs/LATs/LAT05.pdf"],
    ["Union", "Farmerville", "https://unionparishassessor.com/Content/pdf/LATs/LAT05.pdf"],
  ])("shows the official %s LAT 5 path without guessing receipt dates", (county, city, url) => {
    const p: BusinessProfile = { state: "LA", county, city, entityType: "llc" };
    const entry = evaluate(p, { asOf }).items.find(
      (i) => i.formId === "LAT 5" && i.jurisdiction === "county",
    );
    expect(entry?.url?.[0]).toBe(url);
    expect(entry?.deadline).toBe("April 1 or 45 days after receipt, whichever is later");
    expect(entry?.nextDue).toBeUndefined();
  });

  it("shows San José’s confirmed 2027 rate without a filing deadline", () => {
    const result = evaluate(
      { state: "CA", county: "Santa Clara", city: "San Jose", entityType: "llc", employeeCount: 2 },
      { asOf },
    );
    const entry = result.items.find((i) => i.title === "Pay at least the San Jose minimum wage");
    expect(entry?.description).toMatch(/\$18\.45.*\$19\.00.*January 1, 2027/);
    expect(entry?.nextDue).toBeUndefined();
  });

  it("uses monthly Essex calendar entries only with identified short-term rentals", () => {
    const hotel: BusinessProfile = { ...essex, naics: "721110", activities: ["lodging"] };
    const rental: BusinessProfile = { ...essex, activities: ["short-term-rental"] };
    const hotelItems = evaluate(hotel, { asOf }).items;
    expect(
      hotelItems.find((i) => i.title === "File the Essex County occupancy tax return")?.nextDue,
    ).toBeUndefined();
    expect(
      hotelItems.find((i) => i.title === "Register for the Essex County occupancy tax")?.deadline,
    ).toMatch(/30 days before/);
    const files = (p: BusinessProfile) =>
      buildCalendar(p, year).events.filter((e) => e.title === "File the Essex County occupancy tax return");
    expect(files(hotel)).toHaveLength(0);
    expect(files(rental)).toHaveLength(12);
    expect(toICS(files(rental))).toContain("DTSTART;VALUE=DATE:20270120");
  });

  it("does not force a March 1 Ohio renewal for mobile or temporary food", () => {
    const fixed: BusinessProfile = { ...ohio, naics: "722511", activities: ["food-service"] };
    const mobile: BusinessProfile = { ...ohio, naics: "722330", activities: ["food-service", "mobile-food"] };
    const temporary: BusinessProfile = { ...ohio, activities: ["food-service", "temporary-food-vendor"] };
    expect(countyLicense(fixed)?.nextDue).toBe("2027-03-01");
    expect(countyLicense(mobile)?.nextDue).toBeUndefined();
    expect(countyLicense(mobile)?.deadline).toMatch(/before operating/);
    expect(countyLicense(temporary)?.description).toMatch(/cannot be renewed/);
    const cal = (p: BusinessProfile) =>
      buildCalendar(p, year).events.filter((e) => /Knox County food license/i.test(e.title));
    expect(toICS(cal(fixed))).toContain("DTSTART;VALUE=DATE:20270301");
    expect(cal(mobile)).toHaveLength(0);
  });

  it("uses a single Ohio late charge, not a monthly rate", () => {
    const entry = countyLicense({ ...ohio, naics: "722511", activities: ["food-service"] });
    expect(entry?.penalty).toMatchObject({ basis: "percent", rate: 25 });
    expect(entry?.penalty).not.toHaveProperty("percentPerMonth");
  });

  it("does not quote Adams County food-license fees or links in Boone County", () => {
    const entry = evaluate(
      { state: "IL", county: "Boone", city: "Belvidere", entityType: "llc", activities: ["food-service"] },
      { asOf },
    ).items.find((i) => i.jurisdiction === "county" && /food establishment license/i.test(i.title));
    expect(entry?.url).toContain("https://dph.illinois.gov/topics-services/food-safety/retail-food.html");
    expect(entry?.url?.some((u) => u.includes("adamscountyil"))).toBe(false);
    expect(entry?.penalty).toBeUndefined();
    expect(entry?.cost).not.toHaveProperty("max");
  });
});
