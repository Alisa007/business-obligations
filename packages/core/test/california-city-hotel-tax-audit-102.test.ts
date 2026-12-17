import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Victorville",
    "San Bernardino",
    "Check Victorville’s hotel lodging tax return and city filing period",
    "city clerk",
  ],
  [
    "Hesperia",
    "San Bernardino",
    "Use Hesperia’s city lodging tax return and keep exemption documentation",
    "at least three years",
  ],
  [
    "Apple Valley",
    "San Bernardino",
    "Check Apple Valley’s last working day for hotel lodging tax",
    "last working day",
  ],
  [
    "Barstow",
    "San Bernardino",
    "Check Barstow’s quarterly hotel lodging tax return and exemption records",
    "exemption certificate",
  ],
  [
    "Adelanto",
    "San Bernardino",
    "Check Adelanto’s last working day for the quarterly hotel return",
    "each calendar quarter",
  ],
  [
    "Rancho Palos Verdes",
    "Los Angeles",
    "Confirm the city filing period for Rancho Palos Verdes hotel lodging tax",
    "form calls for monthly",
  ],
  [
    "Signal Hill",
    "Los Angeles",
    "Confirm Signal Hill’s hotel lodging tax reporting period before filing",
    "month-end reporting periods",
  ],
  ["Tustin", "Orange", "File Tustin’s city return for quarterly hotel lodging tax", "Orange County form"],
  ["Lake Forest", "Orange", "Check Lake Forest’s receipt cutoff for monthly hotel lodging tax", "20th day"],
  ["Laguna Hills", "Orange", "Check Laguna Hills’ city hotel lodging tax return", "not permission"],
] as const;
const asOf = "2026-12-11";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find(
    (item) => item.ruleId === "local.seeded-city" && item.title === title,
  );
describe("High Desert and Southern California hotel lodging tax filing coverage", () => {
  it.each(cases)(
    "routes %s lodging filing to the city and the correct operator",
    (city, county, title, detail) => {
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
      expect(find(rental, title)).toBeUndefined();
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
