import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Los Banos",
    "Merced",
    "Check and file Los Banos’s hotel lodging tax return",
    "hotel",
    "full amount collected",
  ],
  ["Dixon", "Solano", "Check and file Dixon’s hotel lodging tax return", "hotel", "within 15 days"],
  [
    "Woodland",
    "Yolo",
    "Check and file Woodland’s hotel lodging tax return",
    "hotel",
    "immediately when business ceases",
  ],
  [
    "Gustine",
    "Merced",
    "Check and file Gustine’s hotel lodging tax return",
    "hotel",
    "rents charged and received",
  ],
  [
    "Corning",
    "Tehama",
    "Check and file Corning’s hotel lodging tax return",
    "hotel",
    "not delinquency as the filing date",
  ],
  [
    "Suisun City",
    "Solano",
    "Check and file Suisun City’s hotel lodging tax return",
    "hotel",
    "after each calendar month",
  ],
  ["Williams", "Colusa", "Check and file Williams’s hotel lodging tax return", "hotel", "within 30 days"],
  [
    "Red Bluff",
    "Tehama",
    "Check and file Red Bluff’s hotel lodging tax return",
    "hotel",
    "not the county tax office",
  ],
  ["Willows", "Glenn", "Check and file Willows’s lodging tax return", "all", "even if no tax is due"],
  [
    "Carson",
    "Los Angeles",
    "Check and file Carson’s hotel lodging tax return",
    "hotel",
    "last day of the following month",
  ],
] as const;
const asOf = "2026-12-11";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find(
    (item) => item.ruleId === "local.seeded-city" && item.title === title,
  );
describe("Central Valley and other California cities municipal lodging tax coverage", () => {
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
