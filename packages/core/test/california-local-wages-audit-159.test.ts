import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-13";
const rows = [
  [
    "city",
    "San Mateo",
    "San Mateo",
    "Pay at least the San Mateo minimum wage",
    "$18.60",
    "$19.25",
    "January 1, 2027",
  ],
  [
    "city",
    "Palo Alto",
    "Santa Clara",
    "Pay at least the Palo Alto minimum wage",
    "$18.70",
    "$19.25",
    "January 1, 2027",
  ],
  [
    "city",
    "Cupertino",
    "Santa Clara",
    "Pay at least the Cupertino minimum wage",
    "$18.70",
    "$19.25",
    "January 1, 2027",
  ],
  [
    "city",
    "San Diego",
    "San Diego",
    "Pay at least the San Diego minimum wage",
    "$17.75",
    "$18.35",
    "January 1, 2027",
  ],
  [
    "city",
    "Daly City",
    "San Mateo",
    "Pay at least the Daly City minimum wage",
    "$17.50",
    "$18.10",
    "January 1, 2027",
  ],
  [
    "city",
    "Menlo Park",
    "San Mateo",
    "Pay at least the Menlo Park minimum wage",
    "$17.55",
    "$18.05",
    "January 1, 2027",
  ],
  [
    "city",
    "Richmond",
    "Contra Costa",
    "Pay at least the Richmond minimum wage",
    "$19.18",
    "$19.61",
    "January 1, 2027",
  ],
  [
    "city",
    "Santa Rosa",
    "Sonoma",
    "Pay at least the Santa Rosa minimum wage",
    "$18.21",
    "$18.83",
    "January 1, 2027",
  ],
  [
    "county",
    "Pescadero",
    "San Mateo",
    "Pay the minimum wage for unincorporated San Mateo County work",
    "$17.95",
    "$18.58",
    "January 1, 2027",
  ],
  [
    "hospital",
    "San Diego",
    "San Diego",
    "Check San Diego’s separate hospitality minimum wage",
    "$19.00",
    "$20.50",
    "July 1, 2027",
  ],
] as const;
const find = (p: BusinessProfile, title: string, asOf = date) =>
  evaluate(p, { asOf }).items.find((row) => row.title === title);

describe("California municipal and county wage rate corrections (batch 159)", () => {
  it.each(rows)(
    "returns a scoped, dated wage: %s %s",
    (scope, city, county, title, previous, next, effective) => {
      const p: BusinessProfile = {
        state: "CA",
        city,
        county,
        entityType: "llc",
        employeeCount: 2,
        naics: scope === "hospital" ? "721110" : "445110",
        inUnincorporatedArea: scope === "county",
      };
      const item = find(p, title);
      expect(item).toMatchObject({
        category: "payment",
        jurisdiction: scope === "county" ? "county" : "city",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
      });
      const d = item?.description ?? "";
      expect(d).toContain(previous);
      expect(d).toContain(next);
      expect(d).toContain(effective);
      expect(d.indexOf(previous)).toBeLessThan(d.indexOf(next));
      expect(find(p, title, "2027-01-01")?.description).toBe(d);
      expect(localizeText(d, es)).not.toBe(d);
      expect(item?.cost.amount ?? 0).toBe(0);
      expect(item?.due).toBeUndefined();
      expect(find({ ...p, employeeCount: 0 }, title)).toBeUndefined();
      expect(find({ ...p, inUnincorporatedArea: !p.inUnincorporatedArea }, title)).toBeUndefined();
      expect(
        buildCalendar(p, { from: "2026-12-13", to: "2027-12-31" }).events.some(
          (event) => event.title === title,
        ),
      ).toBe(false);
    },
  );
  it("distinguishes the City of San Mateo from county territory", () => {
    const p: BusinessProfile = {
      state: "CA",
      city: "San Mateo",
      county: "San Mateo",
      employeeCount: 2,
      entityType: "llc",
    };
    const cityTitle = "Pay at least the San Mateo minimum wage";
    const countyTitle = "Pay the minimum wage for unincorporated San Mateo County work";
    expect(find(p, cityTitle)).toBeDefined();
    expect(find(p, countyTitle)).toBeUndefined();
    expect(find({ ...p, inUnincorporatedArea: true }, cityTitle)).toBeUndefined();
    expect(find({ ...p, inUnincorporatedArea: true }, countyTitle)).toBeDefined();
  });
  it("preserves the general San Diego floor and limits the separate hospitality prompt", () => {
    const p: BusinessProfile = {
      state: "CA",
      city: "San Diego",
      county: "San Diego",
      entityType: "llc",
      employeeCount: 2,
      naics: "445110",
    };
    const title = "Check San Diego’s separate hospitality minimum wage";
    expect(find(p, "Pay at least the San Diego minimum wage")).toBeDefined();
    expect(find(p, title)).toBeUndefined();
    const h = find({ ...p, activities: ["covered-hospitality-worksite"] }, title);
    expect(h).toMatchObject({ kind: "prompt" });
    expect(h?.description).toContain("150 guest rooms");
    expect(h?.description).toContain("at least 30 days");
    expect(h?.description).toContain("$22.00");
  });
});
