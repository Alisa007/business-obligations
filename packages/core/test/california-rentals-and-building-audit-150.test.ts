import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const asOf = "2026-12-12";
const fixtures = [
  [
    "Fullerton",
    "Orange",
    "Check Fullerton’s annual license tax for residential rentals",
    "payment",
    "four or more residential housing units",
    "rent",
  ],
  [
    "Concord",
    "Contra Costa",
    "Use Concord’s apartment classification for the business license tax",
    "payment",
    "a four-unit minimum",
    "rent",
  ],
  [
    "Beverly Hills",
    "Los Angeles",
    "Use Beverly Hills’ residential rental business tax classification",
    "payment",
    "Class E, based on gross rental receipts",
    "rent",
  ],
  [
    "Richmond",
    "Contra Costa",
    "Check Richmond’s separate apartment fire inspection and fee",
    "recordkeeping",
    "three or more units",
    "rent",
  ],
  [
    "Pleasanton",
    "Alameda",
    "Use Pleasanton’s building permit category for your project",
    "permit",
    "commercial tenant improvements",
    "build",
  ],
] as const;
const amended = [
  ["Napa", "Napa", "Check the Napa building permit rules", "new Napa permit applications"],
  ["Gardena", "Los Angeles", "Check the Gardena building permit rules", "window replacements"],
  ["Vacaville", "Solano", "Check the Vacaville building permit rules", "eTRAKiT portal"],
  [
    "Redlands",
    "San Bernardino",
    "Get a Redlands building permit before construction work",
    "final inspection for water heater installations and replacements",
  ],
  [
    "Burbank",
    "Los Angeles",
    "Obtain a Burbank building permit when required",
    "projects requiring plan check",
  ],
] as const;
const item = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.title === title);
describe("California rental tax, fire and construction permits (batch 150)", () => {
  it.each(fixtures)("shows the scoped requirement for %s", (city, county, title, category, detail, type) => {
    const p: BusinessProfile = {
      state: "CA",
      entityType: "llc",
      city,
      county,
      naics: type === "rent" ? "531110" : "238220",
    };
    const i = item(p, title);
    expect(i).toMatchObject({
      jurisdiction: "city",
      category,
      kind: "prompt",
      provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
    });
    expect(i?.description).toContain(detail);
    expect(i?.due).toBeUndefined();
    expect(localizeText(i?.description ?? "", es)).not.toBe(i?.description);
    expect(localizeText(title, es)).not.toBe(title);
    expect(item({ ...p, naics: "541611" }, title)).toBeUndefined();
    expect(item({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
    expect(item({ ...p, city: "Redding", county: "Shasta" }, title)).toBeUndefined();
    expect(
      buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events.some((e) => e.title === title),
    ).toBe(false);
  });
  it.each(amended)("corrects the existing building step in %s", (city, county, title, detail) => {
    const p: BusinessProfile = { state: "CA", entityType: "llc", city, county, naics: "238220" };
    const i = item(p, title);
    expect(i?.description.toLowerCase()).toContain(detail.toLowerCase());
    expect(i?.category).toBe("permit");
    expect(i?.due).toBeUndefined();
    expect(localizeText(i?.description ?? "", es)).not.toBe(i?.description);
  });
  it("preserves Richmond’s distinct housing and fire inspection requirements", () => {
    const richmond: BusinessProfile = {
      state: "CA",
      entityType: "llc",
      city: "Richmond",
      county: "Contra Costa",
      naics: "531110",
    };
    expect(item(richmond, "Check Richmond’s recurring residential rental inspection and fees")).toBeDefined();
    expect(item(richmond, "Check Richmond’s separate apartment fire inspection and fee")).toBeDefined();
  });
});
