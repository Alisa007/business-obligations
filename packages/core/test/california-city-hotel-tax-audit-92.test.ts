import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Pacific Grove",
    "Monterey",
    "Confirm and file Pacific Grove’s lodging tax return",
    "all",
    "15th of the following month",
  ],
  [
    "Pacifica",
    "San Mateo",
    "Confirm and file Pacifica’s lodging tax return",
    "all",
    "Finance directs hotels to submit monthly",
  ],
  [
    "Novato",
    "Marin",
    "Confirm and file Novato’s lodging tax return",
    "all",
    "directs registered hosts to file quarterly",
  ],
  ["St. Helena", "Napa", "File St. Helena’s monthly lodging tax return", "all", "even if you had no rentals"],
  [
    "Yountville",
    "Napa",
    "Check and file Yountville’s monthly hotel lodging tax",
    "hotel",
    "next working day",
  ],
  [
    "American Canyon",
    "Napa",
    "Check and file American Canyon’s hotel lodging tax return",
    "hotel",
    "last working day",
  ],
  ["Marina", "Monterey", "Check and file Marina’s lodging tax return", "all", "later delinquency threshold"],
  [
    "Sand City",
    "Monterey",
    "Check and file Sand City’s hotel lodging tax return",
    "hotel",
    "Within 30 days of opening",
  ],
  [
    "Del Rey Oaks",
    "Monterey",
    "Confirm and file Del Rey Oaks’ lodging tax return",
    "all",
    "15th of the following month after each quarter",
  ],
  [
    "Larkspur",
    "Marin",
    "Check and file Larkspur’s hotel lodging tax return",
    "hotel",
    "due immediately when the business ceases",
  ],
] as const;
const asOf = "2026-12-11";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find(
    (item) => item.ruleId === "local.seeded-city" && item.title === title,
  );
describe("Northern California municipal lodging tax coverage", () => {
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
