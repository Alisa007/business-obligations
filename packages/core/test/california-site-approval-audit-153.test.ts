import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const asOf = "2026-12-12";
const rows = [
  [
    "Lancaster",
    "Los Angeles",
    "Get Lancaster’s occupancy certificate for a completed tenant improvement",
    "does not approve a tenant space",
    "permit",
  ],
  [
    "Rancho Cucamonga",
    "San Bernardino",
    "Prepare Rancho Cucamonga’s commercial business license attachments",
    "copy of the executed lease",
    "license",
  ],
  [
    "Fremont",
    "Alameda",
    "Keep Fremont business tax registration current for final inspection",
    "schedule a final building inspection",
    "permit",
  ],
  [
    "Livermore",
    "Alameda",
    "Request Livermore temporary occupancy before the final inspection",
    "before final inspection",
    "permit",
  ],
  [
    "Woodland",
    "Yolo",
    "Obtain Woodland’s commercial occupancy certificate after final approval",
    "clearance of applicable city department conditions",
    "permit",
  ],
  [
    "Redding",
    "Shasta",
    "Complete Redding’s closeout steps before requesting occupancy",
    "provide the required final documents",
    "permit",
  ],
  [
    "Chico",
    "Butte",
    "Check Chico’s additional downtown business license tax application",
    "designated Downtown Parking and Business Improvement Area",
    "payment",
  ],
  [
    "Modesto",
    "Stanislaus",
    "Check Modesto’s project-specific facilities tax before occupancy",
    "whichever comes first",
    "payment",
  ],
  [
    "Elk Grove",
    "Sacramento",
    "Get Elk Grove’s separate commercial tenant improvement permit",
    "shell building permit",
    "permit",
  ],
] as const;
const item = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.title === title);
describe("Commercial site approval and project-specific taxes (batch 153)", () => {
  it.each(rows)("returns appropriate site guidance for %s", (city, county, title, detail, category) => {
    const p: BusinessProfile = {
      state: "CA",
      city,
      county,
      entityType: "llc",
      naics: "445110",
      homeBased: false,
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
    expect(localizeText(title, es)).not.toBe(title);
    expect(localizeText(i?.description ?? "", es)).not.toBe(i?.description);
    expect(item({ ...p, homeBased: true }, title)).toBeUndefined();
    expect(item({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
    expect(item({ ...p, city: "Sacramento", county: "Sacramento" }, title)).toBeUndefined();
    expect(
      buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events.some((e) => e.title === title),
    ).toBe(false);
  });
  it("shows the Riverside County guidance only at an unincorporated commercial location", () => {
    const p: BusinessProfile = {
      state: "CA",
      county: "Riverside",
      city: "Riverside",
      entityType: "llc",
      homeBased: false,
      naics: "722511",
    };
    const title = "Check Riverside County’s occupancy approval even when no construction is planned";
    expect(item(p, title)).toBeUndefined();
    expect(item({ ...p, inUnincorporatedArea: false }, title)).toBeUndefined();
    const county = { ...p, city: "French Valley", inUnincorporatedArea: true };
    const i = item(county, title);
    expect(i).toMatchObject({
      jurisdiction: "county",
      category: "permit",
      kind: "prompt",
      provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
    });
    expect(i?.description).toContain("Environmental Health approval");
    expect(localizeText(i?.description ?? "", es)).not.toBe(i?.description);
    expect(item({ ...county, homeBased: true }, title)).toBeUndefined();
    expect(item({ ...county, county: "San Bernardino" }, title)).toBeUndefined();
    expect(
      buildCalendar(county, { from: "2027-01-01", to: "2027-12-31" }).events.some((e) => e.title === title),
    ).toBe(false);
  });
});
