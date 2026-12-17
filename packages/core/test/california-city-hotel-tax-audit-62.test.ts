import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";
const cases = [
  [
    "Calistoga",
    "Napa",
    "Check Calistoga’s monthly lodging return and shorter reporting periods",
    "weekly or daily",
    "hotel",
  ],
  [
    "San Carlos",
    "San Mateo",
    "Check San Carlos’ lodging return after a missed payment",
    "to weekly",
    "hotel",
  ],
  [
    "Bell",
    "Los Angeles",
    "Check Bell’s quarterly hotel lodging tax and final return",
    "not Bell Gardens",
    "hotel",
  ],
  [
    "Seaside",
    "Monterey",
    "Check Seaside’s hotel lodging tax and tourism district return",
    "before relying on month-end",
    "hotel",
  ],
  [
    "Cathedral City",
    "Riverside",
    "File Cathedral City’s lodging return even with no tax collected",
    "no rent was charged",
    "hotel",
  ],
  [
    "Temecula",
    "Riverside",
    "Check Temecula’s monthly lodging tax and sale or closure filing",
    "corresponding day",
    "hotel",
  ],
  [
    "Fairfield",
    "Solano",
    "Check Fairfield’s lodging tax schedule and written notice",
    "21st or later",
    "hotel",
  ],
  [
    "Vacaville",
    "Solano",
    "Check Vacaville’s city lodging tax and final return",
    "platform collects the guest’s payment",
    "all",
  ],
  [
    "Vallejo",
    "Solano",
    "Check Vallejo’s 20th-day hotel lodging tax receipt deadline",
    "must receive",
    "hotel",
  ],
  [
    "Martinez",
    "Contra Costa",
    "Check Martinez’s quarterly hotel lodging tax and closing return",
    "property inside city limits",
    "hotel",
  ],
] as const;
const asOf = "2026-12-10";
const find = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
describe("California city lodging tax variable filing schedules", () => {
  it.each(cases)("routes %s to the verified municipal filing", (city, county, title, detail, scope) => {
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
    expect(item?.kind).toBe("prompt");
    expect(events).toEqual([]);
  });
});
