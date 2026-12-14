import { describe, expect, it } from "vitest";
import {
  buildCalendar,
  evaluate,
  localCoverage,
  localizeText,
  planLaunch,
  type BusinessProfile,
} from "../src";
import { findCity } from "../src/data";
import { es } from "../src/locales/es";
const date = "2026-12-14";
const base = { state: "CA", homeBased: true, entityType: "llc" } as const;
const rows = [
  [
    "Palos Verdes Estates",
    "Los Angeles",
    "Apply to Palos Verdes Estates Finance for home occupation approval",
    "Finance Director",
  ],
  [
    "National City",
    "San Diego",
    "Submit National City’s Home Occupation Permit application",
    "Planning approval",
  ],
  [
    "Woodlake",
    "Tulare",
    "Apply through Woodlake Planning for a home occupation",
    "business license and home occupation",
  ],
  ["San Ramon", "Contra Costa", "Check the San Ramon home occupation rules", "applications together"],
  [
    "Marysville",
    "Yuba",
    "Check Marysville’s home occupation review before business registration",
    "property owner",
  ],
] as const;
describe("municipal verification batch 213", () => {
  it.each(rows)("shows the applicable home pathway in %s", (city, county, title, detail) => {
    const p: BusinessProfile = { ...base, city, county, inUnincorporatedArea: false };
    const get = (q: BusinessProfile) => evaluate(q, { asOf: date }).items.find((x) => x.title === title);
    const item = get(p);
    expect(item).toMatchObject({
      jurisdiction: "city",
      obligationType: "home_occupation",
      frequency: "once",
    });
    expect(item?.description).toContain(detail);
    expect(localizeText(item?.description ?? "", es)).not.toBe(item?.description);
    expect(get({ ...p, homeBased: false })).toBeUndefined();
    expect(get({ ...p, inUnincorporatedArea: true })).toBeUndefined();
    expect(planLaunch(p, { startDate: date }).steps.some((x) => x.item.title === title)).toBe(true);
    expect(buildCalendar(p, { from: date, to: "2027-12-31" }).events.some((x) => x.title === title)).toBe(
      false,
    );
    if (city === "Marysville") {
      expect(JSON.stringify(item)).toContain("https://www.marysville.ca.us/business-license");
      expect(JSON.stringify(item)).not.toContain("copy-of-planning-zoning-building");
    }
  });
  it.each([
    ["Petaluma", "Sonoma", "$18.93", "$16.10"],
    ["West Hollywood", "Los Angeles", "$20.94", "$20.87"],
  ])("keeps the %s higher ordinance scoped to city employees", (city, county, rate, distinction) => {
    const p: BusinessProfile = { ...base, city, county, employeeCount: 3 };
    const get = (q: BusinessProfile, asOf = date) =>
      evaluate(q, { asOf }).items.find((x) => x.title === `Pay at least the ${city} minimum wage`);
    expect(get(p, "2027-01-01")?.description).toContain(rate);
    expect(get(p)?.description).toContain(distinction);
    expect(localizeText(get(p)?.description ?? "", es)).toContain(rate);
    expect(get({ ...p, employeeCount: 0 })).toBeUndefined();
    expect(get({ ...p, inUnincorporatedArea: true })).toBeUndefined();
  });
  it("keeps Del Mar licenses applicable to home businesses", () => {
    const item = evaluate({ ...base, city: "Del Mar", county: "San Diego" }, { asOf: date }).items.find(
      (x) => x.title === "Obtain a Del Mar business license or tax certificate",
    );
    expect(item?.description).toContain("home-based");
    expect(JSON.stringify(item)).toContain("www.delmar.ca.us/FAQ/Topic");
  });
  it("does not invent a Solano home occupation use permit", () => {
    const p: BusinessProfile = {
      ...base,
      city: "Green Valley",
      county: "Solano",
      inUnincorporatedArea: true,
    };
    const item = evaluate(p, { asOf: date }).items.find(
      (x) => x.jurisdiction === "county" && x.obligationType === "business_license",
    );
    expect(item?.description).toContain("does not require a zoning use permit");
    expect(localizeText(item?.description ?? "", es)).toContain("no requiere permiso de uso");
  });
  it("preserves Moraga’s no-license status while retaining the actual home-use restrictions", () => {
    const entry = findCity("CA", "Moraga", "Contra Costa");
    expect(entry?.status).toBe("none");
    expect(entry?.note).toContain("prohibit customer visits and signs at the home");
    expect(localizeText(entry?.note ?? "", es)).toContain("no permiten visitas de clientes");
    expect(entry && localCoverage(entry, ["business_license"]).business_license).toBe("not_required");
  });
});
