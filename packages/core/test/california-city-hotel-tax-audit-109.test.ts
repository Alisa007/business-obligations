import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Mount Shasta",
    "Siskiyou",
    "Confirm Mount Shasta’s lodging tax due date on the city account",
    "all",
    "30-day cutoff",
  ],
  [
    "Dunsmuir",
    "Siskiyou",
    "Report Dunsmuir lodging receipts quarterly even when Airbnb pays the tax",
    "all",
    "exclusively on Airbnb",
  ],
  [
    "Weed",
    "Siskiyou",
    "Check Weed’s city lodging tax and tourism assessment separately",
    "hotel",
    "different due dates",
  ],
  [
    "Yreka",
    "Siskiyou",
    "Check Yreka’s lodging reporting period in the city portal",
    "hotel",
    "also refers to monthly reporting",
  ],
  [
    "Etna",
    "Siskiyou",
    "Use Etna’s city lodging tax filing for hotels and short-term rentals",
    "all",
    "city clerk",
  ],
  [
    "Carmel",
    "Monterey",
    "Check Carmel-by-the-Sea’s every-other-month lodging tax return",
    "hotel",
    "two-month reporting periods",
  ],
  [
    "King City",
    "Monterey",
    "Use King City’s monthly hotel lodging tax return",
    "hotel",
    "not the Monterey County quarterly form",
  ],
  [
    "Greenfield",
    "Monterey",
    "Check Greenfield’s city lodging tax filing for lodging managers",
    "hotel",
    "residence inns",
  ],
  [
    "Gonzales",
    "Monterey",
    "File Gonzales’ quarterly city hotel lodging tax return",
    "hotel",
    "rents charged and received",
  ],
  [
    "Avenal",
    "Kings",
    "Check Avenal’s quarterly city hotel lodging tax return and payment dates",
    "hotel",
    "delinquent after the last day",
  ],
] as const;
const asOf = "2026-12-12";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find(
    (item) => item.ruleId === "local.seeded-city" && item.title === title,
  );
describe("Siskiyou, Monterey, and Kings county cities lodging tax filing coverage", () => {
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
