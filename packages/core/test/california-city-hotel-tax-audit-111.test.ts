import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  ["Fremont", "Alameda", "File Fremont’s monthly city lodging tax return", "all", "shorter period"],
  [
    "San Leandro",
    "Alameda",
    "Check San Leandro’s hotel and hosted rental tax instructions",
    "all",
    "hosted short-term rental program",
  ],
  ["Newark", "Alameda", "File Newark’s quarterly city hotel tax return", "hotel", "Newark Finance"],
  [
    "Emeryville",
    "Alameda",
    "File Emeryville’s monthly city hotel tax return",
    "hotel",
    "monthly collection reporting",
  ],
  ["Dublin", "Alameda", "File Dublin’s quarterly city hotel tax return", "hotel", "ceases operating"],
  [
    "Palo Alto",
    "Santa Clara",
    "File Palo Alto’s monthly hotel tax return even if no tax is due",
    "hotel",
    "zero-tax return",
  ],
  [
    "Gilroy",
    "Santa Clara",
    "Check Gilroy’s city lodging tax and tourism assessment",
    "all",
    "tourism district assessment",
  ],
  [
    "Cupertino",
    "Santa Clara",
    "Confirm Cupertino’s city hotel tax reporting period",
    "hotel",
    "quarterly filing",
  ],
  ["Campbell", "Santa Clara", "Check Campbell’s monthly city hotel tax return", "hotel", "within 30 days"],
  [
    "Los Gatos",
    "Santa Clara",
    "File Los Gatos’s quarterly lodging return even when no tax is owed",
    "all",
    "Airbnb remits all tax",
  ],
] as const;
const asOf = "2026-12-12";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find(
    (item) => item.ruleId === "local.seeded-city" && item.title === title,
  );
describe("Alameda and Santa Clara County cities lodging tax filing coverage", () => {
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
