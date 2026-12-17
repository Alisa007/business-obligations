import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const asOf = "2026-12-12";
const rows = [
  [
    "Woodland",
    "Yolo",
    "Check Woodland’s new business fire safety inspection",
    "one-time fire safety inspection at no cost",
    "permit",
    "commercial",
    "445110",
  ],
  [
    "Woodland",
    "Yolo",
    "Service covered Woodland kitchen hood suppression every six months",
    "six-month service",
    "recordkeeping",
    "food",
    "722511",
  ],
  [
    "Brea",
    "Orange",
    "Complete Brea’s fire protection review for covered occupancy",
    "after a passing inspection",
    "permit",
    "commercial",
    "445110",
  ],
  [
    "Fremont",
    "Alameda",
    "Check Fremont’s annual assembly fire permit for covered venues",
    "occupant load exceeds 49",
    "permit",
    "assembly",
    "711310",
  ],
  [
    "Elk Grove",
    "Sacramento",
    "Get the separate fire approval for an Elk Grove commercial building permit",
    "separate Fire Department review and approval letter",
    "permit",
    "build",
    "236",
  ],
  [
    "Modesto",
    "Stanislaus",
    "Use Modesto’s separate fire plan submission process",
    "use the upload link it provides",
    "permit",
    "build",
    "236",
  ],
  [
    "Lodi",
    "San Joaquin",
    "Use Lodi’s operational fire permit application for covered assembly uses",
    "places of assembly in its operational permit application",
    "permit",
    "assembly",
    "711310",
  ],
  [
    "Rancho Cucamonga",
    "San Bernardino",
    "Include fire plan review in Rancho Cucamonga tenant improvements",
    "occupancy and occupant load",
    "permit",
    "build",
    "236",
  ],
  [
    "Lancaster",
    "Los Angeles",
    "Verify Lancaster contractor credentials before permit issuance",
    "workers’ compensation certificate on file",
    "permit",
    "build",
    "236",
  ],
] as const;
const item = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.title === title);
describe("Local fire and mobile food approvals (batch 154)", () => {
  it.each(rows)(
    "returns the correct city fire or permit advice for %s",
    (city, county, title, detail, category, key, naics) => {
      const p: BusinessProfile = { state: "CA", city, county, entityType: "llc", homeBased: false, naics };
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
      expect(item({ ...p, city: "Redding", county: "Shasta" }, title)).toBeUndefined();
      if (key !== "commercial") {
        expect(item({ ...p, naics: "541611" }, title)).toBeUndefined();
      }
      expect(
        buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events.some((e) => e.title === title),
      ).toBe(false);
    },
  );
  it("requires HCD clearance only for the covered occupiable unit and preserves the prior-plan exception", () => {
    const p: BusinessProfile = {
      state: "CA",
      city: "San Mateo",
      county: "San Mateo",
      entityType: "llc",
      naics: "722330",
      activities: ["mobile-food"],
    };
    const title = "Check San Mateo County mobile food permit and prior-plan exception";
    const i = item(p, title);
    expect(i?.category).toBe("permit");
    expect(i?.description).toContain("with plumbing or electricity");
    expect(i?.description).toContain("less than one year ago");
    expect(i?.description).toContain("even if the seller’s permit is current");
    expect(localizeText(i?.description ?? "", es)).toContain("plomería o electricidad");
    expect(item({ ...p, city: "San Francisco", county: "San Francisco" }, title)).toBeUndefined();
    expect(
      buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events.some((e) => e.title === title),
    ).toBe(false);
  });
});
