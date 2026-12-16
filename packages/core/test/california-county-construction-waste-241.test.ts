import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const counties = [
  ["San Diego", "San Diego", "Check the San Diego County debris management permit", "90% of inert material"],
  [
    "San Mateo",
    "San Mateo",
    "Check San Mateo County’s construction waste management plan",
    "all inert solids",
  ],
  ["Los Angeles", "Pasadena", "Check Los Angeles County’s construction debris clearance", "EPIC-LA"],
  ["Contra Costa", "Walnut Creek", "Check Contra Costa County’s Green Halo debris plan", "65% by weight"],
  ["Sonoma", "Santa Rosa", "Track Sonoma County construction debris in Green Halo", "65% of other material"],
  [
    "Sacramento",
    "Sacramento",
    "Check Sacramento County’s construction debris reporting process",
    "September 14, 2026",
  ],
  [
    "San Bernardino",
    "Ontario",
    "Check San Bernardino County’s construction waste plan in EZOP",
    "Part I through EZOP",
  ],
  [
    "Alameda",
    "Oakland",
    "Check Alameda County’s construction and demolition debris plan",
    "65% diversion target",
  ],
  [
    "Placer",
    "Roseville",
    "Check the Placer County construction waste plan",
    "Building Services before permit issuance",
  ],
  ["Ventura", "Oxnard", "Check Ventura County’s construction recycling plan and report", "Citizen Access"],
] as const;
const countyItem = (p: BusinessProfile, title: string) =>
  evaluate(p).items.find((i) => i.ruleId === "local.seeded-county" && i.title === title);

describe("unincorporated California county construction debris (batch 241)", () => {
  it.each(counties)("shows %s only for a covered unincorporated project", (county, city, title, detail) => {
    const profile = {
      state: "CA",
      city,
      county,
      entityType: "llc",
      projectTypes: ["demolition"],
    } satisfies BusinessProfile;
    const rural = { ...profile, inUnincorporatedArea: true };
    const item = countyItem(rural, title);
    expect(item).toMatchObject({ jurisdiction: "county", frequency: "per_event" });
    expect(item?.description).toContain(detail);
    expect(item?.url[0]).toMatch(/^https:/);
    expect(localizeText(item!.title, es)).not.toBe(item!.title);
    expect(localizeText(item!.description, es)).not.toBe(item!.description);
    expect(countyItem({ ...profile, inUnincorporatedArea: false }, title)).toBeUndefined();
    if (county === "Los Angeles" || county === "Contra Costa") {
      expect(countyItem(profile, title)).toMatchObject({
        kind: "prompt",
        provenance: { confidence: "unconfirmed" },
      });
    } else {
      expect(countyItem(profile, title)).toBeUndefined();
    }
    expect(countyItem({ ...rural, projectTypes: ["new_construction"] }, title)).toBeDefined();
    expect(countyItem({ ...rural, projectTypes: ["electrical"] }, title)).toBeUndefined();
    expect(countyItem({ ...rural, projectTypes: [], activities: ["construction"] }, title)).toBeUndefined();
    expect(
      buildCalendar(rural, { from: "2027-01-01", to: "2027-12-31" }).events.some((e) => e.title === title),
    ).toBe(false);
  });

  it("retains the separate city path for incorporated San Diego", () => {
    const profile: BusinessProfile = {
      state: "CA",
      city: "San Diego",
      county: "San Diego",
      entityType: "llc",
      projectTypes: ["demolition"],
      inUnincorporatedArea: false,
    };
    expect(
      evaluate(profile).items.some(
        (i) => i.title === "Check San Diego’s construction debris plan and deposit",
      ),
    ).toBe(true);
  });
});
