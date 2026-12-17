import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";

const cases = [
  [
    "Bakersfield",
    "Kern",
    "Gather the Kern County cottage food application documents",
    "seller’s permit or local business tax certificate",
  ],
  [
    "Martinez",
    "Contra Costa",
    "Use Contra Costa County’s cottage food registration, permit or renewal paperwork",
    "changed business or residential address",
  ],
  ["Napa", "Napa", "Use the Napa County cottage food registration or permit packet", "initial inspection"],
  ["Davis", "Yolo", "Submit the Yolo County cottage food application and labels", "product and label review"],
  [
    "Redwood City",
    "San Mateo",
    "Apply for San Mateo County cottage food approval through MyEHS",
    "filing and management through MyEHS",
  ],
  [
    "San Jose",
    "Santa Clara",
    "Use the Santa Clara County cottage food packet and water documentation",
    "proof of potable water",
  ],
  [
    "Santa Cruz",
    "Santa Cruz",
    "Use Santa Cruz County’s cottage food forms and check well testing",
    "state-certified laboratory",
  ],
  [
    "San Diego",
    "San Diego",
    "Use San Diego County’s current cottage food application and label procedure",
    "without prior county label review",
  ],
  [
    "Fairfield",
    "Solano",
    "Use Solano County’s cottage food route for your sales method",
    "bed-and-breakfast operations separately",
  ],
  [
    "Auburn",
    "Placer",
    "Apply for Placer County cottage food approval and check event permits",
    "Temporary Food Facility procedure",
  ],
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

describe("Additional California local cottage food applications", () => {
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
      plan(profile("San Diego", "San Diego")).filter(
        (i) => i.ruleId === "industry.california-cottage-food-safety",
      ),
    ).toHaveLength(2);
  });
  it("keeps an unrelated home-meal operator on the MEHKO path", () => {
    const p = { ...profile("Fairfield", "Solano"), activities: ["mehko"] };
    expect(plan(p).some((i) => i.title.includes("microenterprise home kitchen"))).toBe(true);
    expect(plan(p).some((i) => i.title === cases[8][2])).toBe(false);
  });
});
