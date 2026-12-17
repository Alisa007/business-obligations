import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  ["Oakley", "Contra Costa", "File Oakley’s quarterly city lodging tax return", "closing return"],
  ["Danville", "Contra Costa", "Use Danville’s quarterly town lodging tax return", "not on a county return"],
  ["Clayton", "Contra Costa", "Check Clayton’s quarterly city hotel tax return", "City Clerk"],
  [
    "El Cerrito",
    "Contra Costa",
    "File El Cerrito’s quarterly hotel or motel lodging tax",
    "hotel or motel location",
  ],
  [
    "Hercules",
    "Contra Costa",
    "Report and remit Hercules’s quarterly city lodging tax",
    "remit the full tax",
  ],
  [
    "Pleasant Hill",
    "Contra Costa",
    "File Pleasant Hill’s quarterly city hotel tax return",
    "ceases operating",
  ],
  [
    "San Pablo",
    "Contra Costa",
    "File San Pablo’s monthly city hotel tax on taxable rent",
    "travel agency commissions",
  ],
  ["Saratoga", "Santa Clara", "Check Saratoga’s assigned hotel tax reporting period", "exemption summary"],
  [
    "Los Altos",
    "Santa Clara",
    "Check Los Altos’s quarterly city hotel tax and special agreements",
    "estimated-payment agreement",
  ],
  [
    "East Palo Alto",
    "San Mateo",
    "Check East Palo Alto’s receipts-based city hotel tax schedule",
    "outside the stated ranges",
  ],
] as const;
const asOf = "2026-12-12";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find(
    (item) => item.ruleId === "local.seeded-city" && item.title === title,
  );
describe("Contra Costa, San Mateo and Santa Clara County cities lodging tax filing coverage", () => {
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
      expect(find(rental, title)).toBeUndefined();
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
