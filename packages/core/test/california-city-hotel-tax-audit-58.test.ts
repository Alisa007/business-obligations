import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";
const cases = [
  [
    "South San Francisco",
    "San Mateo",
    "File South San Francisco’s monthly hotel lodging tax return",
    "conference center tax",
    "hotel",
    "-1",
  ],
  [
    "Redwood City",
    "San Mateo",
    "Check Redwood City’s lodging tax reporting cycle",
    "hotel portal offers monthly remittance",
    "all",
    null,
  ],
  [
    "Upland",
    "San Bernardino",
    "Check Upland’s quarterly lodging tax return and closure filing",
    "no matching date",
    "all",
    null,
  ],
  [
    "Redding",
    "Shasta",
    "File Redding’s monthly city lodging tax return by the 20th",
    "20th of the following month",
    "all",
    "20",
  ],
  [
    "Clovis",
    "Fresno",
    "Check Clovis’ quarterly hotel room tax dates",
    "after which tax is delinquent",
    "hotel",
    null,
  ],
  [
    "Roseville",
    "Placer",
    "Check Roseville’s city lodging tax reporting period",
    "submit the return and payment immediately",
    "all",
    null,
  ],
  [
    "Garden Grove",
    "Orange",
    "Check Garden Grove’s hotel visitors tax and dormant-period exception",
    "prior 90 days",
    "hotel",
    null,
  ],
  [
    "Buena Park",
    "Orange",
    "Check Buena Park’s lodging tax cycle and earlier business-day cutoff",
    "preceding business day",
    "all",
    null,
  ],
  [
    "Costa Mesa",
    "Orange",
    "Check Costa Mesa’s city lodging tax reporting period",
    "different reporting period",
    "hotel",
    null,
  ],
  [
    "San Clemente",
    "Orange",
    "File San Clemente’s quarterly short-term lodging tax return",
    "30 calendar days",
    "str",
    null,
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
