import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";
const cases = [
  [
    "Truckee",
    "Nevada",
    "Check Truckee’s quarterly town lodging tax return",
    "even without rentals",
    "all",
    null,
  ],
  [
    "Paso Robles",
    "San Luis Obispo",
    "File Paso Robles’ monthly city lodging tax return",
    "even if no tax is due",
    "all",
    "-1",
  ],
  [
    "San Mateo",
    "San Mateo",
    "File San Mateo’s city lodging tax return by month-end",
    "HdL filing route",
    "all",
    "-1",
  ],
  ["Davis", "Yolo", "Check Davis’ quarterly city lodging tax return", "shorter filing period", "all", null],
  [
    "Seaside",
    "Monterey",
    "File Seaside’s short-term rental lodging tax return by the 15th",
    "15th of the following month",
    "str",
    "15",
  ],
  [
    "San Bruno",
    "San Mateo",
    "Check San Bruno’s hotel lodging tax reporting period",
    "publishes a monthly hotel form",
    "hotel",
    null,
  ],
  ["Orange", "Orange", "File the City of Orange’s monthly lodging tax return", "owners portal", "all", "-1"],
  [
    "Fullerton",
    "Orange",
    "Check Fullerton’s city lodging tax return and reporting period",
    "shorter period",
    "all",
    null,
  ],
  [
    "San Bernardino",
    "San Bernardino",
    "File San Bernardino’s city hotel lodging tax return by the 25th",
    "25th of the following month",
    "hotel",
    "25",
  ],
  [
    "Burlingame",
    "San Mateo",
    "File Burlingame’s city lodging tax return through HdL",
    "its own filing route",
    "all",
    "-1",
  ],
] as const;
const asOf = "2026-12-10";
const find = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
describe("California local lodging tax reporting and scope", () => {
  it.each(cases)("routes %s to the verified municipal filing", (city, county, title, detail, scope, day) => {
    const hotel: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "721110" };
    const apartment = { ...hotel, naics: "531110" };
    const vacation = { ...apartment, activities: ["short-term-rental"] };
    const lodging = scope === "str" ? vacation : hotel;
    const item = find(lodging, title);
    expect(item).toMatchObject({
      jurisdiction: "city",
      obligationType: "lodging_tax",
      provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
    });
    expect(item?.description).toContain(detail);
    expect(find(apartment, title)).toBeUndefined();
    expect(find({ ...lodging, inUnincorporatedArea: true }, title)).toBeUndefined();
    expect(Boolean(find(vacation, title))).toBe(scope !== "hotel");
    expect(Boolean(find(hotel, title))).toBe(scope !== "str");
    expect(
      evaluate(lodging, { asOf }).items.some(
        (i) => i.jurisdiction === "county" && i.obligationType === "lodging_tax",
      ),
    ).toBe(false);
    if (city === "Truckee") {
      expect(find({ ...hotel, county: "Placer" }, title)).toBeDefined();
    }
    const events = buildCalendar(lodging, { from: "2027-02-01", to: "2027-02-28" })
      .events.filter((e) => e.title === title)
      .map((e) => e.date);
    if (day) {
      expect(events).toEqual(["2027-02-" + (day === "-1" ? "28" : day)]);
    } else {
      expect(item?.kind).toBe("prompt");
      expect(events).toEqual([]);
    }
  });
});
