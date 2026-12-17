import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Beaumont",
    "Riverside",
    "Check Beaumont’s quarterly hotel lodging tax return",
    "hotel",
    "shorter reporting period",
  ],
  [
    "Fontana",
    "San Bernardino",
    "File Fontana’s city hotel lodging tax return and check closure timing",
    "hotel",
    "due immediately",
  ],
  ["Chino", "San Bernardino", "Check Chino’s quarterly hotel lodging tax return", "hotel", "not Chino Hills"],
  [
    "Montclair",
    "San Bernardino",
    "File Montclair’s hotel lodging report with the city treasurer",
    "hotel",
    "city treasurer",
  ],
  [
    "Norco",
    "Riverside",
    "Check Norco’s city finance return for hotel lodging tax",
    "hotel",
    "Finance Director",
  ],
  [
    "Jurupa Valley",
    "Riverside",
    "Confirm Jurupa Valley’s hotel lodging tax receipt date",
    "hotel",
    "30th day",
  ],
  [
    "Eastvale",
    "Riverside",
    "Check Eastvale’s last working day for hotel lodging tax",
    "hotel",
    "last working day",
  ],
  [
    "Canyon Lake",
    "Riverside",
    "Check Canyon Lake’s hotel lodging tax reporting period",
    "hotel",
    "whether or not received",
  ],
  [
    "Menifee",
    "Riverside",
    "Check Menifee’s monthly hotel lodging tax return",
    "hotel",
    "credit card service charges",
  ],
  [
    "Claremont",
    "Los Angeles",
    "Check Claremont’s monthly lodging tax return and payment cutoff",
    "all",
    "payment without penalty",
  ],
] as const;
const asOf = "2026-12-11";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find(
    (item) => item.ruleId === "local.seeded-city" && item.title === title,
  );
describe("Inland and eastern Los Angeles County lodging tax filing coverage", () => {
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
      const item = find(hotel, title);
      expect(item).toMatchObject({
        jurisdiction: "city",
        obligationType: "lodging_tax",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
      });
      expect(item?.description).toContain(detail);
      expect(localizeText(title, es)).not.toBe(title);
      expect(localizeText(item!.description, es)).not.toBe(item!.description);
      expect(find(apartment, title)).toBeUndefined();
      expect(Boolean(find(rental, title))).toBe(scope === "all");
      expect(find({ ...hotel, inUnincorporatedArea: true }, title)).toBeUndefined();
      expect(
        evaluate(hotel, { asOf }).items.some(
          (i) => i.jurisdiction === "county" && i.obligationType === "lodging_tax",
        ),
      ).toBe(false);
      const events = buildCalendar(hotel, { from: "2027-02-01", to: "2027-03-31" }).events.filter(
        (e) => e.title === title,
      );
      expect(events).toEqual([]);
      expect(item?.kind).toBe("prompt");
      expect(item?.due).toBeUndefined();
    },
  );
});
