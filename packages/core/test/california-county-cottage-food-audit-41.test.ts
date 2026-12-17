import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";

const cases = [
  ["Chico", "Butte", "Use the Butte County cottage food application", "temporary vendor form"],
  [
    "Fresno",
    "Fresno",
    "Submit the Fresno County cottage food packet for your sales class",
    "self-certification checklist",
  ],
  [
    "Eureka",
    "Humboldt",
    "Use Humboldt County’s cottage food registration, permit or renewal form",
    "separate Class A renewal form",
  ],
  [
    "Salinas",
    "Monterey",
    "Choose Monterey County’s Class A or Class B cottage food application",
    "mail within California",
  ],
  [
    "Riverside",
    "Riverside",
    "Submit the Riverside County cottage food application and check inspection",
    "before the Class B home inspection",
  ],
  [
    "Arroyo Grande",
    "San Luis Obispo",
    "File the San Luis Obispo County cottage food application or renewal",
    "apply for or renew",
  ],
  [
    "Santa Maria",
    "Santa Barbara",
    "Use Santa Barbara County’s cottage food application and inspection route",
    "preopening inspection",
  ],
  [
    "Santa Rosa",
    "Sonoma",
    "Apply for and renew the Sonoma County cottage food registration or permit",
    "annual renewal",
  ],
  [
    "Redlands",
    "San Bernardino",
    "Use San Bernardino County cottage food forms for the correct class",
    "complaints for either class",
  ],
  ["Redding", "Shasta", "Submit Shasta County’s cottage food application and product labels", "private well"],
] as const;
const asOf = "2026-12-10";
const profile = (city: string, county: string): BusinessProfile => ({
  state: "CA",
  city,
  county,
  entityType: "llc",
  homeBased: true,
  activities: ["cottage-food"],
});
const plan = (p: BusinessProfile) => evaluate(p, { asOf }).items;
const local = (p: BusinessProfile, title: string) =>
  plan(p).find((item) => item.ruleId === "local.seeded-county" && item.title === title);

describe("California local cottage food applications", () => {
  it.each(cases)(
    "routes a home cottage food operator in %s to its county agency",
    (city, county, title, detail) => {
      const p = profile(city, county);
      const item = local(p, title);
      expect(item).toMatchObject({
        jurisdiction: "county",
        obligationType: "food_permit",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
      });
      expect(item?.description).toContain(detail);
      expect(local({ ...p, activities: ["cottage-food"] }, title)).toBeDefined();
      expect(local({ ...p, activities: ["mehko"] }, title)).toBeUndefined();
      expect(local({ ...p, homeBased: false }, title)).toBeUndefined();
      expect(
        buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events.some((e) => e.title === title),
      ).toBe(false);
    },
  );
  it("also retains the separate state cottage food safety guidance", () => {
    expect(
      plan(profile("Fresno", "Fresno")).filter((i) => i.ruleId === "industry.california-cottage-food-safety"),
    ).toHaveLength(2);
  });
  it("keeps an unrelated home-meal operator on the MEHKO path", () => {
    const p = { ...profile("Riverside", "Riverside"), activities: ["mehko"] };
    expect(plan(p).some((i) => i.title.includes("microenterprise home kitchen"))).toBe(true);
    expect(plan(p).some((i) => i.title === cases[4][2])).toBe(false);
  });
});
