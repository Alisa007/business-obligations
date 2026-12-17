import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-13";
const rows = [
  ["Half Moon Bay", "San Mateo", "$17.91", "$18.52", "January 1, 2027"],
  ["Hayward", "Alameda", "$17.79", "$18.39", "January 1, 2027"],
  ["Burlingame", "San Mateo", "$17.86", "$18.47", "January 1, 2027"],
  ["South San Francisco", "San Mateo", "$18.15", "$18.75", "January 1, 2027"],
  ["Belmont", "San Mateo", "$18.95", "$19.60", "January 1, 2027"],
  ["El Cerrito", "Contra Costa", "$18.82", "$19.36", "January 1, 2027"],
  ["Milpitas", "Santa Clara", "$18.50", "", "July 1, 2026"],
  ["Alameda", "Alameda", "$17.76", "", "July 1, 2026"],
  ["Fremont", "Alameda", "$18.05", "", "July 1, 2026"],
  ["Emeryville", "Alameda", "$20.34", "", "July 1, 2026"],
] as const;
const find = (p: BusinessProfile, title: string, asOf = date) =>
  evaluate(p, { asOf }).items.find((row) => row.title === title);
describe("California city wage rate corrections (batch 160)", () => {
  it.each(rows)("qualifies the wage floor in %s", (city, county, rate, upcoming, effective) => {
    const title = `Pay at least the ${city} minimum wage`;
    const p: BusinessProfile = {
      state: "CA",
      city,
      county,
      entityType: "llc",
      employeeCount: 2,
      inUnincorporatedArea: false,
    };
    const item = find(p, title);
    expect(item).toMatchObject({
      category: "payment",
      jurisdiction: "city",
      provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
    });
    const d = item?.description ?? "";
    expect(d).toContain(rate);
    expect(d).toContain(effective);
    if (upcoming) {
      expect(d).toContain(upcoming);
      expect(d.indexOf(rate)).toBeLessThan(d.indexOf(upcoming));
      expect(find(p, title, "2027-01-01")?.description).toBe(d);
    }
    expect(localizeText(d, es)).toContain(rate);
    expect(localizeText(d, es)).not.toBe(d);
    expect(item?.cost.amount ?? 0).toBe(0);
    expect(item?.due).toBeUndefined();
    expect(find({ ...p, employeeCount: 0 }, title)).toBeUndefined();
    expect(find({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
    expect(
      buildCalendar(p, { from: date, to: "2027-07-15" }).events.some((event) => event.title === title),
    ).toBe(false);
  });
  it("does not imply every Hayward employer pays the large employer's rate", () => {
    const p: BusinessProfile = {
      state: "CA",
      city: "Hayward",
      county: "Alameda",
      entityType: "llc",
      employeeCount: 2,
    };
    const description = find(p, "Pay at least the Hayward minimum wage")?.description ?? "";
    expect(description).toContain("26 or more");
    expect(description).toContain("25 or fewer");
    expect(description).toContain("$16.90");
    expect(description).toContain("$17.40");
    expect(description).toContain("outside Hayward");
  });
});
