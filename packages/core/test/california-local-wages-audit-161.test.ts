import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-13";
const rows = [
  ["San Francisco", "San Francisco", "$19.61", "July 1, 2026"],
  ["Los Angeles", "Los Angeles", "$18.42", "July 1, 2026"],
  ["Santa Monica", "Los Angeles", "$18.47", "July 1, 2026"],
  ["West Hollywood", "Los Angeles", "$20.25", "December 31, 2026"],
  ["Berkeley", "Alameda", "$19.61", "July 1, 2026"],
  ["Mountain View", "Santa Clara", "$20.25", "January 1, 2027"],
  ["Sunnyvale", "Santa Clara", "$19.50", "January 1, 2026"],
  ["Oakland", "Alameda", "$17.34", "January 1, 2026"],
] as const;
const get = (p: BusinessProfile, title: string, asOf = date) =>
  evaluate(p, { asOf }).items.find((x) => x.title === title);
const profile = (city: string, county: string): BusinessProfile => ({
  state: "CA",
  city,
  county,
  employeeCount: 3,
  entityType: "llc",
  inUnincorporatedArea: false,
});
const calendarHas = (p: BusinessProfile, title: string) =>
  buildCalendar(p, { from: date, to: "2027-12-31" }).events.some((e) => e.title === title);
describe("California municipal and agricultural wages (batch 161)", () => {
  it.each(rows)("returns a dated municipal wage in %s", (city, county, rate, effective) => {
    const title = `Pay at least the ${city} minimum wage`;
    const p = profile(city, county);
    const w = get(p, title);
    expect(w).toMatchObject({
      jurisdiction: "city",
      category: "payment",
      provenance: {
        checkedOn: expect.toSatisfy(
          (on: string) =>
            on >= (["Oakland", "Sunnyvale", "West Hollywood"].includes(city) ? "2026-12-14" : date),
        ),
      },
    });
    const d = w?.description ?? "";
    expect(d).toContain(rate);
    expect(d).toContain(effective);
    expect(localizeText(d, es)).toContain(rate);
    expect(localizeText(d, es)).not.toBe(d);
    expect(w?.cost.amount ?? 0).toBe(0);
    expect(w?.due).toBeUndefined();
    expect(get({ ...p, employeeCount: 0 }, title)).toBeUndefined();
    expect(get({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
    expect(calendarHas(p, title)).toBe(false);
  });
  it("keeps the separate Santa Monica hotel floor conditional and allows hotel worksite suppliers", () => {
    const p = profile("Santa Monica", "Los Angeles");
    const title = "Check Santa Monica's separate hotel worker minimum wage";
    expect(get({ ...p, naics: "445110" }, title)).toBeUndefined();
    for (const extra of [{ naics: "721110" }, { activities: ["hotel-property-services"] }]) {
      const row = get({ ...p, ...extra }, title);
      expect(row).toMatchObject({ kind: "prompt", jurisdiction: "city" });
      expect(row?.description).toContain("$25.00");
      expect(row?.description).toContain("July 1, 2026 through June 30, 2027");
      expect(row?.description).toContain("youth hostels");
      expect(localizeText(row?.description ?? "", es)).toContain("$25.00");
      expect(calendarHas({ ...p, ...extra }, title)).toBe(false);
    }
    expect(get({ ...p, inUnincorporatedArea: true, naics: "721110" }, title)).toBeUndefined();
  });
  it("does not apply California's higher agricultural rate to every farm worker or other states", () => {
    const p = profile("Fresno", "Fresno");
    const title = "Check California's minimum wage for certain agricultural workers";
    const candidate = { ...p, naics: "111219" };
    const a = get(candidate, title);
    expect(a).toMatchObject({ kind: "prompt", jurisdiction: "state", state: "CA", cost: { amount: 0 } });
    expect(a?.description).toContain("$20.40");
    expect(a?.description).toContain("January 1, 2027");
    expect(a?.description).toContain("same employer in the same county");
    expect(a?.description).toContain("state-approved");
    expect(localizeText(a?.description ?? "", es)).toContain("mismo empleador");
    expect(get(candidate, title, "2027-01-01")?.description).toBe(a?.description);
    expect(get({ ...p, activities: ["agricultural-employment"] }, title)).toBeDefined();
    expect(get({ ...candidate, employeeCount: 0 }, title)).toBeUndefined();
    expect(get({ ...p, naics: "445110" }, title)).toBeUndefined();
    expect(
      get(
        { state: "AZ", city: "Yuma", county: "Yuma", employeeCount: 3, entityType: "llc", naics: "111219" },
        title,
      ),
    ).toBeUndefined();
    expect(calendarHas(candidate, title)).toBe(false);
  });
  it("distinguishes Los Angeles county and city, and West Hollywood's two worker categories", () => {
    const la = profile("Los Angeles", "Los Angeles");
    expect(get(la, "Pay at least the Los Angeles minimum wage")?.description).toContain("$18.42");
    expect(get(la, "Check unincorporated Los Angeles County minimum wage")).toBeUndefined();
    expect(
      get(
        { ...la, city: "Altadena", inUnincorporatedArea: true },
        "Check unincorporated Los Angeles County minimum wage",
      )?.description,
    ).toContain("$18.47");
    const wh = get(profile("West Hollywood", "Los Angeles"), "Pay at least the West Hollywood minimum wage");
    expect(wh?.description).toContain("$20.87");
    expect(wh?.description).toContain("December 31, 2026");
  });
});
