import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";
const cases = [
  [
    "Elk Grove",
    "Sacramento",
    "Confirm Elk Grove’s lodging tax reporting period",
    "period assigned",
    "all",
    null,
  ],
  [
    "Folsom",
    "Sacramento",
    "Check Folsom’s quarterly lodging tax and final return",
    "within 60 days",
    "all",
    null,
  ],
  [
    "Huntington Beach",
    "Orange",
    "Check Huntington Beach’s last business day for hotel lodging tax",
    "must receive both",
    "hotel",
    null,
  ],
  [
    "Dana Point",
    "Orange",
    "Check Dana Point’s hotel or short-term rental lodging tax deadline",
    "after each calendar quarter",
    "all",
    null,
  ],
  [
    "West Hollywood",
    "Los Angeles",
    "File West Hollywood’s monthly hotel lodging tax and tourism district return",
    "tourism improvement district assessment",
    "hotel",
    "-1",
  ],
  ["Mill Valley", "Marin", "Check Mill Valley’s monthly lodging tax cutoff", "within 25 days", "all", null],
  [
    "San Dimas",
    "Los Angeles",
    "Check San Dimas’ quarterly hotel lodging tax and closure filing",
    "city clerk sets",
    "hotel",
    null,
  ],
  [
    "Rancho Mirage",
    "Riverside",
    "Check Rancho Mirage’s hotel lodging tax reporting period",
    "thirteen 28-day periods",
    "hotel",
    null,
  ],
  ["Indio", "Riverside", "File Indio’s monthly lodging tax return", "even with no revenue", "all", "-1"],
  [
    "Pasadena",
    "Los Angeles",
    "File Pasadena’s hotel lodging tax and district return by the 20th",
    "same form",
    "hotel",
    "20",
  ],
] as const;
const asOf = "2026-12-10";
const find = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
describe("Additional California city lodging reporting and scope", () => {
  it.each(cases)("routes %s to the verified municipal filing", (city, county, title, detail, scope, day) => {
    const hotel: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "721110" };
    const apartment = { ...hotel, naics: "531110" };
    const vacation = { ...apartment, activities: ["short-term-rental"] };
    const lodging = hotel;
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
    expect(find(hotel, title)).toBeDefined();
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
