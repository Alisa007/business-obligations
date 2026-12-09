import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, findCity } from "../src";
import { COUNTY_JURISDICTIONS } from "../src/data";

const base = { state: "CA", entityType: "llc", employeeCount: 4 } as const;

describe("California audit corrections", () => {
  it("uses the incorporated city and its correct county", () => {
    expect(findCity("CA", "Fontana")?.counties).toEqual(["San Bernardino"]);
    expect(findCity("CA", "Madera")?.counties).toEqual(["Madera"]);
    expect(findCity("CA", "North Hills")?.city).toBe("Los Angeles");
  });

  it.each([
    ["North Hills", "Los Angeles", "Los Angeles Office of Finance"],
    ["East Palo Alto", "San Mateo", "City of East Palo Alto Business License Division"],
  ])(
    "uses the actual licensing authority for %s instead of a generic certificate",
    (city, county, authority) => {
      const items = evaluate({ ...base, city, county }).items;
      expect(items.some((item) => item.category === "license" && item.authority === authority)).toBe(true);
      expect(items.some((item) => item.ruleId === "local.business-license")).toBe(false);
    },
  );

  it("uses the last day of February and omits repealed San Francisco payroll tax", () => {
    const profile = { ...base, city: "San Francisco", county: "San Francisco" };
    const { events, result } = buildCalendar(profile, { from: "2028-01-01", to: "2028-12-31" });
    expect(result.items.some((item) => /San Francisco payroll expense tax/i.test(item.title))).toBe(false);
    expect(
      events.find((event) => event.title === "Renew San Francisco Business Registration Certificate")?.date,
    ).toBe("2028-02-29");
  });

  it("makes 571-L an applicability check in all 58 counties", () => {
    const countyRules = COUNTY_JURISDICTIONS.filter((entry) => entry.state === "CA").flatMap((entry) =>
      entry.items.filter((item) => item.id.endsWith(".business-personal-property")),
    );
    expect(countyRules).toHaveLength(58);
    expect(countyRules.every((item) => item.kind === "prompt" && !item.rrule && !item.due)).toBe(true);

    const profile = { ...base, city: "Oakland", county: "Alameda" };
    const { events, result } = buildCalendar(profile, { from: "2027-01-01", to: "2027-12-31" });
    const item = result.items.find((entry) => entry.obligationType === "property_tax_return");
    expect(item).toMatchObject({ kind: "prompt", provenance: { confidence: "checked" } });
    expect(item?.description).toContain("if the assessor requests it");
    expect(events.some((event) => /business personal property return/i.test(event.title))).toBe(false);
  });
});
