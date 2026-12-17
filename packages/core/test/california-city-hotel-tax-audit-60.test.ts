import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";
const cases = [
  [
    "Arcadia",
    "Los Angeles",
    "Check Arcadia’s quarterly hotel lodging tax return",
    "shorter reporting period",
    "hotel",
    null,
  ],
  [
    "Laguna Beach",
    "Orange",
    "Check Laguna Beach’s hotel room tax and final return",
    "file and pay immediately",
    "hotel",
    null,
  ],
  [
    "Sonoma",
    "Sonoma",
    "Check the City of Sonoma’s hotel lodging tax return",
    "separate from the county",
    "hotel",
    null,
  ],
  [
    "San Rafael",
    "Marin",
    "Check San Rafael’s hotel lodging tax reporting period",
    "mailing address",
    "hotel",
    null,
  ],
  [
    "Sausalito",
    "Marin",
    "File Sausalito’s monthly hotel lodging tax return by the 20th",
    "not authorization",
    "hotel",
    "20",
  ],
  [
    "Lompoc",
    "Santa Barbara",
    "Check Lompoc’s hotel lodging tax and closure filing",
    "instead of waiting",
    "hotel",
    null,
  ],
  [
    "Carpinteria",
    "Santa Barbara",
    "File Carpinteria’s quarterly lodging tax return even with no tax due",
    "even when no tax is due",
    "all",
    null,
  ],
  [
    "Morro Bay",
    "San Luis Obispo",
    "Check Morro Bay’s lodging tax reporting period",
    "shorter reporting period",
    "all",
    null,
  ],
  [
    "Alameda",
    "Alameda",
    "Check Alameda’s lodging tax reporting cycle and file the return",
    "from paying an existing balance",
    "hotel",
    null,
  ],
  [
    "West Hollywood",
    "Los Angeles",
    "Pay West Hollywood’s licensed home-sharing lodging tax monthly",
    "Licensed home-sharing operators",
    "str",
    "-1",
  ],
] as const;
const asOf = "2026-12-10";
const find = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
describe("California home-sharing and hotel lodging filings", () => {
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
