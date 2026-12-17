import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const cities = [
  ["San Diego", "San Diego", "Check San Diego’s construction debris plan and deposit", "180 days"],
  [
    "Los Angeles",
    "Los Angeles",
    "Use Los Angeles’s approved route for mixed construction debris",
    "city-certified",
  ],
  [
    "San Francisco",
    "San Francisco",
    "Check San Francisco’s construction debris recovery plan",
    "Material Reduction and Recovery Plan",
  ],
  [
    "San Jose",
    "Santa Clara",
    "Check San José’s construction diversion deposit and refund",
    "project address or permit number",
  ],
  [
    "Oakland",
    "Alameda",
    "File Oakland’s construction recycling plan and final report",
    "100% of inert debris",
  ],
  [
    "Berkeley",
    "Alameda",
    "Track Berkeley’s construction debris diversion in Green Halo",
    "65% of nonhazardous",
  ],
  ["Pasadena", "Los Angeles", "File Pasadena’s construction waste plan and compliance report", "75%"],
  [
    "Santa Monica",
    "Los Angeles",
    "Submit Santa Monica’s construction waste plan in Waste Tracker",
    "before calling for final inspection",
  ],
  ["Sacramento", "Sacramento", "Submit Sacramento’s building or wrecking waste plan", "January 15, 2026"],
  [
    "Long Beach",
    "Los Angeles",
    "Check Long Beach’s construction debris deposit and 90-day refund window",
    "90 days after project completion",
  ],
] as const;
const reverifiedCities = new Set([
  "San Francisco",
  "San Jose",
  "Oakland",
  "Pasadena",
  "Santa Monica",
  "Sacramento",
]);
const find = (p: BusinessProfile, title: string) =>
  evaluate(p).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);

describe("California city construction debris routing (batch 240)", () => {
  it.each(cities)("shows %s rules only for an applicable city project", (city, county, title, fragment) => {
    const base: BusinessProfile = { state: "CA", city, county, entityType: "llc" };
    const p = { ...base, projectTypes: ["demolition"] } satisfies BusinessProfile;
    const item = find(p, title);
    expect(item).toMatchObject({
      jurisdiction: "city",
      frequency: "per_event",
      provenance: {
        checkedOn: expect.toSatisfy(
          (on: string) => on >= (reverifiedCities.has(city) ? "2026-12-16" : "2026-12-15"),
        ),
      },
    });
    expect(item?.description).toContain(fragment);
    expect(item?.url[0]).toMatch(/^https:/);
    expect(localizeText(item!.title, es)).not.toBe(item!.title);
    expect(localizeText(item!.description, es)).not.toBe(item!.description);
    expect(find({ ...base, projectTypes: ["new_construction"] }, title)).toBeDefined();
    expect(find({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
    expect(find({ ...base, projectTypes: ["electrical"] }, title)).toBeUndefined();
    expect(find({ ...base, activities: ["construction"] }, title)).toBeUndefined();
    expect(
      buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events.some((e) => e.title === title),
    ).toBe(false);
  });
});
