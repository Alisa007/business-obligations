import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";
const cases = [
  [
    "Mountain View",
    "Santa Clara",
    "Check Mountain View’s quarterly lodging tax filing",
    "timely receipt or postmark",
    "all",
    null,
  ],
  [
    "Monterey",
    "Monterey",
    "Check Monterey’s city lodging tax return and 15th-day deadline",
    "15th of the following month",
    "all",
    null,
  ],
  [
    "Santa Clara",
    "Santa Clara",
    "Check Santa Clara’s quarterly city lodging tax and district charges",
    "unless Finance assigns a shorter period",
    "all",
    null,
  ],
  [
    "Visalia",
    "Tulare",
    "File Visalia’s monthly city lodging tax return",
    "includes permitted short-term rentals",
    "all",
    "-1",
  ],
  [
    "Sunnyvale",
    "Santa Clara",
    "Check Sunnyvale’s lodging tax receipt deadline and platform coverage",
    "a postmark is not enough",
    "all",
    null,
  ],
  [
    "Bakersfield",
    "Kern",
    "Check Bakersfield’s city lodging tax return in the filing portal",
    "not the balance-only payment option",
    "all",
    null,
  ],
  [
    "Santa Rosa",
    "Sonoma",
    "Check Santa Rosa’s quarterly lodging tax return and tourism assessments",
    "no qualifying rents",
    "all",
    null,
  ],
  [
    "Pismo Beach",
    "San Luis Obispo",
    "Check Pismo Beach’s monthly lodging tax return and receipt deadline",
    "even without rent or tax",
    "all",
    null,
  ],
  [
    "Chico",
    "Butte",
    "File Chico’s monthly city lodging tax return",
    "last day of the following month",
    "all",
    "-1",
  ],
  [
    "Palm Desert",
    "Riverside",
    "File Palm Desert’s monthly short-term rental lodging tax return",
    "but not the separate 1% tourism assessment",
    "str",
    "-1",
  ],
] as const;
const asOf = "2026-12-10";
const find = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
describe("California city lodging deadlines and filing routes", () => {
  it.each(cases)("routes %s to the verified city filing", (city, county, title, detail, scope, day) => {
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
    expect(find(vacation, title)).toBeDefined();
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
