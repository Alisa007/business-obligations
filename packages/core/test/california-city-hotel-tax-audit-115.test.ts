import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Stockton",
    "San Joaquin",
    "File Stockton’s quarterly city hotel lodging tax return",
    "hotel",
    "unincorporated county return",
  ],
  ["Tracy", "San Joaquin", "Use Tracy’s quarterly city hotel tax portal", "hotel", "city filing service"],
  [
    "Manteca",
    "San Joaquin",
    "Check Manteca’s city lodging tax and short-term rental documentation",
    "all",
    "proof of remittance",
  ],
  [
    "Lodi",
    "San Joaquin",
    "File Lodi’s quarterly lodging tax and check its tourism assessment",
    "all",
    "separate tourism improvement district assessment",
  ],
  [
    "Lathrop",
    "San Joaquin",
    "Confirm Lathrop’s assigned city hotel tax reporting cycle",
    "hotel",
    "heading refers to a monthly return",
  ],
  ["Ripon", "San Joaquin", "File Ripon’s quarterly city lodging tax return", "hotel", "not to the county"],
  [
    "Rancho Cordova",
    "Sacramento",
    "Use Rancho Cordova’s monthly city lodging tax instructions",
    "hotel",
    "mentions quarterly setup",
  ],
  [
    "Citrus Heights",
    "Sacramento",
    "File Citrus Heights’s quarterly city lodging tax return",
    "hotel",
    "not Sacramento County’s instructions",
  ],
  [
    "West Sacramento",
    "Yolo",
    "File West Sacramento’s quarterly lodging tax through its city processor",
    "hotel",
    "rather than sending a return to City Hall",
  ],
  ["Galt", "Sacramento", "File Galt’s quarterly city hotel lodging tax", "hotel", "inside Galt"],
] as const;
const asOf = "2026-12-12";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find(
    (item) => item.ruleId === "local.seeded-city" && item.title === title,
  );
describe("Sacramento, San Joaquin and Yolo County cities lodging tax filing coverage", () => {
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
