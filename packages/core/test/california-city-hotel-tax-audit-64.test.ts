import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";
const cases = [
  ["Torrance", "Los Angeles", "Check Torrance’s lodging tax and Airbnb offset", "Airbnb", "all", null],
  [
    "Pico Rivera",
    "Los Angeles",
    "Check Pico Rivera’s hotel lodging tax and closing return",
    "close immediately",
    "hotel",
    null,
  ],
  [
    "Huntington Park",
    "Los Angeles",
    "Check Huntington Park’s last working day for lodging tax",
    "last working day",
    "hotel",
    null,
  ],
  [
    "Culver City",
    "Los Angeles",
    "Check Culver City’s hotel lodging tax filing period",
    "Self-Service",
    "hotel",
    null,
  ],
  [
    "El Segundo",
    "Los Angeles",
    "Check El Segundo’s assigned lodging tax cycle before filing",
    "HdL",
    "hotel",
    null,
  ],
  [
    "Burbank",
    "Los Angeles",
    "File Burbank’s monthly hotel lodging tax return",
    "closes immediately",
    "hotel",
    "28",
  ],
  [
    "Glendale",
    "Los Angeles",
    "File Glendale’s hotel or home-sharing lodging tax by the 25th",
    "by the 25th",
    "all",
    "25",
  ],
  [
    "Inglewood",
    "Los Angeles",
    "Check Inglewood’s separate hotel and short-term rental reporting",
    "monthly short-term rental",
    "all",
    null,
  ],
  [
    "Simi Valley",
    "Ventura",
    "Check Simi Valley’s separate quarterly short-term rental permit report",
    "by the 15th",
    "str",
    null,
  ],
  [
    "Rancho Cucamonga",
    "San Bernardino",
    "Check Rancho Cucamonga’s assigned lodging tax period",
    "quarterly",
    "all",
    null,
  ],
] as const;
const asOf = "2026-12-10";
const find = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
describe("California hotel and vacation-rental reporting differences", () => {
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
      expect(events).toEqual(["2027-02-" + day]);
    } else {
      expect(item?.kind).toBe("prompt");
      expect(events).toEqual([]);
    }
  });
});
