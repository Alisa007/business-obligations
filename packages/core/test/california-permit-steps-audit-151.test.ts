import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const asOf = "2026-12-12";
const fixtures = [
  [
    "Arcadia",
    "Los Angeles",
    "Use Arcadia EDGE for covered building permit applications",
    "permit",
    "post-entitlement residential development",
    "building",
  ],
  [
    "Glendale",
    "Los Angeles",
    "Get Glendale building approval for commercial tenant improvements",
    "permit",
    "the property owner’s information",
    "building",
  ],
  [
    "Concord",
    "Contra Costa",
    "Check Concord’s separate multifamily rental safety inspection",
    "recordkeeping",
    "two-year inspection cycle",
    "rental",
  ],
] as const;
const amended = [
  [
    "Irvine",
    "Orange",
    "Get a Irvine building permit before construction work",
    "not new no-plan-check applications",
  ],
  ["Pasadena", "Los Angeles", "Check the Pasadena building permit rules", "commercial seismic retrofit"],
  ["Orange", "Orange", "Check the Orange building permit rules", "including for residential projects"],
  ["Santa Clara", "Santa Clara", "Check the Santa Clara building permit rules", "printed in color"],
  ["Fullerton", "Orange", "Check the Fullerton building permit rules", "EasyDev"],
  [
    "San Mateo",
    "San Mateo",
    "Get a San Mateo building permit before construction work",
    "without plan check or construction drawings",
  ],
  [
    "San Rafael",
    "Marin",
    "Get a San Rafael building permit before construction work",
    "inspections on permits that originated in eTRAKiT",
  ],
] as const;
const item = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.title === title);
describe("California permit paths and inspections (batch 151)", () => {
  it.each(fixtures)("shows the scoped requirement for %s", (city, county, title, category, detail, type) => {
    const p: BusinessProfile = {
      state: "CA",
      entityType: "llc",
      city,
      county,
      naics: type === "rental" ? "531110" : "238220",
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
  it("keeps Concord inspection separate from its registry and license tax", () => {
    const p: BusinessProfile = {
      state: "CA",
      city: "Concord",
      county: "Contra Costa",
      entityType: "llc",
      naics: "531110",
    };
    expect(item(p, "Register covered Concord residential rentals each year")).toBeDefined();
    expect(item(p, "Use Concord’s apartment classification for the business license tax")).toBeDefined();
    expect(item(p, "Check Concord’s separate multifamily rental safety inspection")).toBeDefined();
  });
});
