import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Merced",
    "Merced",
    "File the City of Merced’s quarterly hotel lodging tax return",
    "hotel",
    "not the Merced County form",
  ],
  [
    "Livingston",
    "Merced",
    "File Livingston’s city hotel lodging tax return",
    "hotel",
    "rents charged and received",
  ],
  [
    "Reedley",
    "Fresno",
    "Check Reedley’s last-working-day cutoff for quarterly hotel tax",
    "hotel",
    "last working day",
  ],
  [
    "Yucca Valley",
    "San Bernardino",
    "Check Yucca Valley’s filing schedule for vacation rental lodging tax",
    "str",
    "annual filing election",
  ],
  [
    "Banning",
    "Riverside",
    "Confirm Banning’s quarterly hotel lodging tax filing cutoff",
    "hotel",
    "cutoff shown for your account",
  ],
  [
    "Huron",
    "Fresno",
    "Check Huron’s city hotel tax filing and delinquency dates",
    "hotel",
    "delinquent after the last day",
  ],
  [
    "Kingsburg",
    "Fresno",
    "File Kingsburg’s quarterly transient room tax return",
    "hotel",
    "transient room tax return",
  ],
  [
    "Coalinga",
    "Fresno",
    "Check Coalinga’s quarterly lodging tax return and payment dates",
    "hotel",
    "payment due on the first day",
  ],
  [
    "Mendota",
    "Fresno",
    "Check Mendota’s monthly hotel tax cutoff and quarterly approval",
    "hotel",
    "written consent",
  ],
  [
    "Fowler",
    "Fresno",
    "Use Fowler’s quarterly city lodging tax return",
    "all",
    "Short-term rentals are also covered",
  ],
] as const;
const asOf = "2026-12-11";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find(
    (item) => item.ruleId === "local.seeded-city" && item.title === title,
  );
describe("Central Valley and inland California cities lodging tax filing coverage", () => {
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
      const operator = scope === "str" ? rental : hotel;
      const item = find(operator, title);
      expect(Boolean(find(hotel, title))).toBe(scope !== "str");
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
