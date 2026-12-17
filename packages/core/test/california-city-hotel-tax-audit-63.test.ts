import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";
const cases = [
  [
    "Port Hueneme",
    "Ventura",
    "Check Port Hueneme’s separate hotel and vacation rental returns",
    "quarterly hotel or motel",
    "all",
    null,
  ],
  [
    "Camarillo",
    "Ventura",
    "File Camarillo’s hotel lodging tax return by the 15th",
    "obtain a postmark",
    "hotel",
    "15",
  ],
  [
    "Santa Paula",
    "Ventura",
    "Check Santa Paula’s hotel lodging tax and final return",
    "closure or sale",
    "hotel",
    null,
  ],
  [
    "Fillmore",
    "Ventura",
    "Check Fillmore’s hotel or platform-based rental lodging tax cycle",
    "both platform and owner",
    "all",
    null,
  ],
  [
    "Bellflower",
    "Los Angeles",
    "Check Bellflower’s hotel lodging return and buyer’s first report",
    "from the sale date",
    "hotel",
    null,
  ],
  [
    "Bell Gardens",
    "Los Angeles",
    "Check Bell Gardens’ quarterly hotel lodging tax and closing return",
    "not the City of Bell",
    "hotel",
    null,
  ],
  [
    "Norwalk",
    "Los Angeles",
    "Check Norwalk’s lodging tax reporting period and exempt rents",
    "claim no lodging tax",
    "hotel",
    null,
  ],
  [
    "Downey",
    "Los Angeles",
    "Check Downey’s hotel room tax return and reporting cycle",
    "unincorporated Los Angeles County",
    "hotel",
    null,
  ],
  [
    "Lakewood",
    "Los Angeles",
    "Check Lakewood’s hotel and home-sharing lodging tax return",
    "home-sharing rentals",
    "all",
    null,
  ],
  [
    "Cerritos",
    "Los Angeles",
    "File Cerritos’ hotel lodging tax return by the 10th",
    "later penalty threshold",
    "hotel",
    "10",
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
      expect(events).toEqual(["2027-02-" + day]);
    } else {
      expect(item?.kind).toBe("prompt");
      expect(events).toEqual([]);
    }
  });
});
