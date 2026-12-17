import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Shasta Lake",
    "Shasta",
    "File Shasta Lake’s quarterly city lodging tax return",
    "all",
    "separate short-term rental return",
  ],
  [
    "Oroville",
    "Butte",
    "Check Oroville’s monthly hotel lodging return and small-balance exception",
    "hotel",
    "quarterly backstop",
  ],
  [
    "Paradise",
    "Butte",
    "File Paradise’s quarterly town lodging tax return",
    "all",
    "separate from the rental permit",
  ],
  ["Anderson", "Shasta", "File Anderson’s city lodging tax return", "hotel", "gross and exempt rents"],
  [
    "Gridley",
    "Butte",
    "Check Gridley’s city lodging tax collection and return",
    "hotel",
    "when the guest pays the rent",
  ],
  ["Rio Vista", "Solano", "File Rio Vista’s quarterly city hotel tax return", "hotel", "Rio Vista Finance"],
  [
    "Escalon",
    "San Joaquin",
    "File Escalon’s quarterly city hotel lodging tax",
    "hotel",
    "not just the amount of tax",
  ],
  [
    "Isleton",
    "Sacramento",
    "Check Isleton’s city lodging tax quarter-end payment and delinquency",
    "hotel",
    "payable at quarter-end",
  ],
  [
    "Point Arena",
    "Mendocino",
    "Check Point Arena’s city lodging cycle by operator type",
    "all",
    "platform does not collect payment",
  ],
  [
    "Sutter Creek",
    "Amador",
    "Check Sutter Creek’s monthly city hotel tax reporting",
    "hotel",
    "monthly city tax submission",
  ],
] as const;
const asOf = "2026-12-12";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find(
    (item) => item.ruleId === "local.seeded-city" && item.title === title,
  );
describe("Northern California city and town filings lodging tax filing coverage", () => {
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
        provenance: {
          checkedOn: expect.toSatisfy((on: string) => on >= (city === "Point Arena" ? "2026-12-15" : asOf)),
        },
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
