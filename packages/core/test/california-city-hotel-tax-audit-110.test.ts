import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  ["Daly City", "San Mateo", "File Daly City’s quarterly lodging tax return", "all", "qualifying deductions"],
  [
    "Milpitas",
    "Santa Clara",
    "File Milpitas’s monthly city lodging tax return",
    "all",
    "last day of the following month",
  ],
  [
    "Menlo Park",
    "San Mateo",
    "Use Menlo Park’s monthly city lodging tax filing",
    "all",
    "register for a city account",
  ],
  [
    "Belmont",
    "San Mateo",
    "Check Belmont’s quarterly city hotel tax return",
    "hotel",
    "shorter reporting period",
  ],
  [
    "Millbrae",
    "San Mateo",
    "Check Millbrae’s lodging tax return and platform reporting",
    "all",
    "tenth day of each month",
  ],
  [
    "Half Moon Bay",
    "San Mateo",
    "Confirm Half Moon Bay’s city lodging tax period and district assessment",
    "all",
    "city-business-day cutoff",
  ],
  [
    "Union City",
    "Alameda",
    "Check Union City’s hotel and short-term rental tax filing rules",
    "all",
    "exclusively through Airbnb",
  ],
  [
    "Hayward",
    "Alameda",
    "Check Hayward’s city hotel tax and emergency services charge",
    "hotel",
    "Emergency Services Facilities Tax",
  ],
  [
    "Livermore",
    "Alameda",
    "File Livermore’s city lodging tax on the correct cycle",
    "all",
    "only accepts quarterly payments",
  ],
  ["Albany", "Alameda", "File Albany’s quarterly city hotel tax return", "hotel", "when operations cease"],
] as const;
const asOf = "2026-12-12";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find(
    (item) => item.ruleId === "local.seeded-city" && item.title === title,
  );
describe("Bay Area cities lodging tax filing coverage", () => {
  it.each(cases)(
    "routes %s lodging filing to the city and the correct operator",
    (city, county, title, scope, detail) => {
      const hotel: BusinessProfile = {
        state: "CA",
        city,
        county,
        entityType: "llc",
        naics: "721110",
        inUnincorporatedArea: false,
      };
      const apartment = { ...hotel, naics: "531110" };
      const rental = { ...apartment, activities: ["short-term-rental"] };
      const operator = hotel;
      const item = find(operator, title);
      expect(item).toMatchObject({
        jurisdiction: "city",
        obligationType: "lodging_tax",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
      });
      expect(item?.description).toContain(detail);
      expect(localizeText(title, es)).not.toBe(title);
      expect(localizeText(item!.description, es)).not.toBe(item!.description);
      expect(find(apartment, title)).toBeUndefined();
      expect(Boolean(find(rental, title))).toBe(scope !== "hotel");
      expect(find({ ...operator, inUnincorporatedArea: true }, title)).toBeUndefined();
      expect(
        evaluate(operator, { asOf }).items.some(
          (i) => i.jurisdiction === "county" && i.obligationType === "lodging_tax",
        ),
      ).toBe(false);
      const events = buildCalendar(operator, { from: "2027-02-01", to: "2027-03-31" }).events.filter(
        (e) => e.title === title,
      );
      expect(events).toEqual([]);
      expect(item?.kind).toBe("prompt");
      expect(item?.due).toBeUndefined();
    },
  );
});
