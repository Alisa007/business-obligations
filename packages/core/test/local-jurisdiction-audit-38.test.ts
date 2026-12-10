import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";

const asOf = "2026-12-10";
const ca = (city: string, county: string, extra: Partial<BusinessProfile> = {}): BusinessProfile => ({
  entityType: "llc",
  state: "CA",
  city,
  county,
  ...extra,
});
const la = (city: string, county: string, extra: Partial<BusinessProfile> = {}): BusinessProfile => ({
  entityType: "llc",
  state: "LA",
  city,
  county,
  naics: "721110",
  ...extra,
});
const items = (p: BusinessProfile) => evaluate(p, { asOf }).items;
const local = (p: BusinessProfile, type: string) =>
  items(p).find((row) => row.ruleId.startsWith("local.seeded-") && row.obligationType === type);
const dates = (p: BusinessProfile, title: string | undefined) =>
  buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events.filter((e) => e.title === title);

describe("California city applicability and verified renewal terms", () => {
  it("routes Laguna Hills businesses to COUO, not a general license", () => {
    const p = ca("Laguna Hills", "Orange", { inUnincorporatedArea: false });
    expect(local(p, "certificate_of_occupancy")?.authority).toBe(
      "City of Laguna Hills Community Development Department",
    );
    expect(items(p).some((r) => r.ruleId === "local.business-license")).toBe(false);
    expect(items(p).some((r) => r.ruleId === "local.certificate-of-occupancy")).toBe(false);
    expect(local({ ...p, inUnincorporatedArea: true }, "certificate_of_occupancy")).toBeUndefined();
  });

  it("shows Solana Beach's current renewal cutoff without projecting it to later cycles", () => {
    const p = ca("Solana Beach", "San Diego");
    const certificate = local(p, "business_license");
    expect(certificate?.description).toContain("January 31, 2027");
    expect(certificate?.description).toContain("following calendar year");
    expect(dates(p, certificate?.title)).toHaveLength(0);
  });

  it("keeps Etna's license class and payment period conditional", () => {
    const p = ca("Etna", "Siskiyou");
    const item = local(p, "business_license");
    expect(item?.kind).toBe("prompt");
    expect(item?.description).toContain("daily or quarterly");
    expect(dates(p, item?.title)).toHaveLength(0);
  });

  it("requires Buellton's separate planning clearance only for a home occupation in town", () => {
    const p = ca("Buellton", "Santa Barbara", { homeBased: true });
    expect(local(p, "zoning")?.authority).toBe("City of Buellton Planning Department");
    expect(local({ ...p, homeBased: false }, "zoning")?.jurisdiction).not.toBe("city");
    expect(local({ ...p, inUnincorporatedArea: true }, "zoning")?.jurisdiction).toBe("county");
    expect(items(p).some((r) => r.ruleId === "local.business-license")).toBe(true);
  });
});

describe("Louisiana lodging filing routes", () => {
  it.each([
    ["Belle Chasse", "Plaquemines", "Column C", false],
    ["Many", "Sabine", "separate payment", true],
    ["Leesville", "Vernon", "separate Vernon Parish tourism return", true],
    ["Franklinton", "Washington", "separate occupancy tax section", true],
  ] as const)(
    "uses the correct filing for %s and excludes unrelated businesses",
    (city, county, detail, campsites) => {
      const p = la(city, county);
      const row = local(p, "lodging_tax");
      expect(row?.description).toContain(detail);
      expect(row?.provenance.checkedOn).toBe(asOf);
      expect(Boolean(local({ ...p, naics: "721211" }, "lodging_tax"))).toBe(campsites);
      expect(local({ ...p, naics: "445110" }, "lodging_tax")).toBeUndefined();
      expect(dates(p, row?.title)).toHaveLength(0);
    },
  );

  it("distinguishes the two Duson returns and does not assign the Acadia form outside town", () => {
    const ac = la("Duson", "Acadia");
    const lf = la("Duson", "Lafayette");
    expect(local(ac, "lodging_tax")?.url[0]).toContain("within-Acadia-Par");
    expect(local(ac, "lodging_tax")?.kind).toBe("prompt");
    expect(local(lf, "lodging_tax")?.url.join(" ")).toContain("within-Laf-Par");
    expect(local({ ...ac, inUnincorporatedArea: true }, "lodging_tax")).toBeUndefined();
    expect(local({ ...ac, city: "Rayne" }, "lodging_tax")).toBeUndefined();
  });

  it("uses the tax period rather than the mailing date for the East Baton Rouge form change", () => {
    const row = items(la("Central", "East Baton Rouge")).find(
      (i) => i.formId === "East Baton Rouge Hotel/Motel Tax Report",
    );
    expect(row?.description).toContain("not with a December return filed in January");
    expect(row?.url.join(" ")).toContain("Hotel-Motel-Return-after-January-1-2027.pdf");
  });
});
