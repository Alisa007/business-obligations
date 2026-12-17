import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";
const cases = [
  [
    "Malibu",
    "Los Angeles",
    "Check Malibu’s city lodging tax reporting period",
    "different reporting period",
    "all",
    null,
  ],
  [
    "Twentynine Palms",
    "San Bernardino",
    "File Twentynine Palms’ quarterly vacation rental report even with no bookings",
    "do not submit the host’s report",
    "str",
    null,
  ],
  ["Winters", "Yolo", "Check Winters’ hotel lodging tax and closing return", "immediately if", "hotel", null],
  [
    "Benicia",
    "Solano",
    "Check Benicia’s city hotel lodging tax reporting period",
    "payment with the return",
    "hotel",
    null,
  ],
  [
    "Brisbane",
    "San Mateo",
    "File Brisbane’s monthly lodging tax return",
    "voluntary collection agreement",
    "all",
    "-1",
  ],
  [
    "Hanford",
    "Kings",
    "Check Hanford’s quarterly lodging tax return",
    "period assigned to your account",
    "all",
    null,
  ],
  [
    "Morgan Hill",
    "Santa Clara",
    "Check Morgan Hill’s hotel lodging tax return even when no tax is due",
    "even when no tax is due",
    "hotel",
    null,
  ],
  [
    "Nevada City",
    "Nevada",
    "File Nevada City’s quarterly hosted rental tax and activity reports",
    "Vrbo does not pay",
    "str",
    null,
  ],
  [
    "Oxnard",
    "Ventura",
    "Check Oxnard’s lodging tax schedule and 15-day closing return",
    "within 15 days of closure",
    "all",
    null,
  ],
  [
    "Ventura",
    "Ventura",
    "Use Ventura’s monthly hotel lodging tax return",
    "quarterly vacation-rental form",
    "hotel",
    null,
  ],
] as const;
const asOf = "2026-12-10";
const find = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
describe("California city lodging platform and filing rules", () => {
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
      expect(events).toEqual(["2027-02-28"]);
    } else {
      expect(item?.kind).toBe("prompt");
      expect(events).toEqual([]);
    }
  });
});
