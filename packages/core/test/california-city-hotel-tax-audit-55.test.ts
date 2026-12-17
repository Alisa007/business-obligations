import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";

const cases = [
  [
    "Fresno",
    "Fresno",
    "Check Fresno’s city lodging tax return and assigned filing cycle",
    "filing cycle",
    "all",
  ],
  [
    "Long Beach",
    "Los Angeles",
    "File Long Beach’s monthly city lodging tax return",
    "separate monthly reporting process",
    "all",
  ],
  [
    "Palm Springs",
    "Riverside",
    "Check Palm Springs’ monthly lodging tax receipt deadline",
    "receipt, not postmark",
    "all",
  ],
  [
    "San Jose",
    "Santa Clara",
    "Check San José’s hotel lodging tax rate and filing cycle",
    "12% total",
    "hotel",
  ],
  [
    "Carlsbad",
    "San Diego",
    "Check Carlsbad’s lodging tax and platform remittance rules",
    "Vrbo/HomeAway",
    "all",
  ],
  [
    "San Luis Obispo",
    "San Luis Obispo",
    "File San Luis Obispo’s homestay lodging tax report",
    "even when Airbnb remits all the tax",
    "str",
  ],
  [
    "Berkeley",
    "Alameda",
    "Check Berkeley’s monthly lodging tax return for your rental type",
    "separate 2% enforcement fee",
    "all",
  ],
  [
    "Santa Cruz",
    "Santa Cruz",
    "Check Santa Cruz’s last-business-day lodging tax deadline",
    "last business day",
    "all",
  ],
  ["Napa", "Napa", "Check Napa’s second-month deadline for lodging tax", "October is due December 10", "all"],
  [
    "Ventura",
    "Ventura",
    "File Ventura’s quarterly short-term vacation rental tax return",
    "including quarters with zero rent",
    "str",
  ],
] as const;
const asOf = "2026-12-10";
const find = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);

describe("California separate city lodging tax return pathways", () => {
  it.each(cases)("routes %s to its city return for covered lodging", (city, county, title, detail, scope) => {
    const hotel: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "721110" };
    const apartment = { ...hotel, naics: "531110" };
    const shortStay = { ...apartment, activities: ["short-term-rental"] };
    const included = scope === "str" ? shortStay : hotel;
    const item = find(included, title);
    expect(item).toMatchObject({
      kind: "prompt",
      jurisdiction: "city",
      obligationType: "lodging_tax",
      provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
    });
    expect(item?.description).toContain(detail);
    expect(find(apartment, title)).toBeUndefined();
    expect(find({ ...included, inUnincorporatedArea: true }, title)).toBeUndefined();
    expect(Boolean(find(hotel, title))).toBe(scope !== "str");
    expect(Boolean(find(shortStay, title))).toBe(scope !== "hotel");
    expect(
      evaluate(included, { asOf }).items.some(
        (i) => i.jurisdiction === "county" && i.obligationType === "lodging_tax",
      ),
    ).toBe(false);
    expect(
      buildCalendar(included, { from: "2027-01-01", to: "2027-12-31" }).events.filter(
        (e) => e.title === title,
      ),
    ).toEqual([]);
  });
});
