import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Antioch",
    "Contra Costa",
    "File Antioch’s quarterly city hotel lodging tax return",
    "hotel",
    "final return and payment",
  ],
  [
    "Concord",
    "Contra Costa",
    "Check Concord’s monthly hotel lodging tax and tourism assessment",
    "hotel",
    "separate tourism district assessment",
  ],
  [
    "Richmond",
    "Contra Costa",
    "File Richmond’s city lodging tax for hotels and short-term rentals",
    "all",
    "hosts using online platforms",
  ],
  [
    "San Ramon",
    "Contra Costa",
    "File San Ramon’s quarterly hotel tax return even without receipts",
    "hotel",
    "collected no rent",
  ],
  [
    "Pittsburg",
    "Contra Costa",
    "File Pittsburg’s quarterly city hotel tax return",
    "hotel",
    "rents charged and received",
  ],
  [
    "Pleasanton",
    "Alameda",
    "Check Pleasanton’s quarterly city hotel tax filing",
    "hotel",
    "rate applicable to the stay",
  ],
  [
    "Walnut Creek",
    "Contra Costa",
    "Use Walnut Creek’s quarterly city hotel tax return",
    "hotel",
    "within Walnut Creek city limits",
  ],
  [
    "Watsonville",
    "Santa Cruz",
    "Check Watsonville’s quarterly return and monthly no-rental filing",
    "all",
    "month without rentals",
  ],
  [
    "Scotts Valley",
    "Santa Cruz",
    "File Scotts Valley’s monthly city hotel tax return",
    "hotel",
    "preceding month’s lodging return",
  ],
  [
    "Capitola",
    "Santa Cruz",
    "File Capitola’s monthly lodging tax even with no rent",
    "all",
    "July 2026 reporting period",
  ],
] as const;
const asOf = "2026-12-12";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find(
    (item) => item.ruleId === "local.seeded-city" && item.title === title,
  );
describe("Alameda, Contra Costa and Santa Cruz County cities lodging tax filing coverage", () => {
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
