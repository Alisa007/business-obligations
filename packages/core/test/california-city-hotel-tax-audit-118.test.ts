import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  ["Needles", "San Bernardino", "File Needles’ monthly city lodging tax return", "all-rv", "within 30 days"],
  ["Blythe", "Riverside", "Use Blythe’s monthly city hotel tax return", "hotel", "some registrations"],
  [
    "Bishop",
    "Inyo",
    "File Bishop’s city lodging tax and tourism assessment return",
    "all",
    "separate short-term rental form",
  ],
  [
    "Soledad",
    "Monterey",
    "File Soledad’s quarterly city hotel lodging tax return",
    "hotel",
    "fillable city return",
  ],
  [
    "Marysville",
    "Yuba",
    "File Marysville’s quarterly city hotel lodging tax return",
    "hotel",
    "when the business closes",
  ],
  [
    "Alturas",
    "Modoc",
    "File Alturas’ quarterly city lodging tax return",
    "hotel-rv",
    "overnight trailer parks",
  ],
  ["Oakdale", "Stanislaus", "File Oakdale’s city hotel lodging tax return", "hotel", "when collecting rent"],
  [
    "Westlake Village",
    "Los Angeles",
    "File Westlake Village’s monthly city hotel tax return",
    "hotel",
    "explain any adjustments",
  ],
  [
    "Patterson",
    "Stanislaus",
    "File Patterson’s city lodging tax return for hotels and RV parks",
    "hotel-rv",
    "hotels and RV parks",
  ],
  ["Ione", "Amador", "File Ione’s quarterly city hotel lodging tax return", "hotel", "operations cease"],
] as const;
const asOf = "2026-12-12";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find(
    (item) => item.ruleId === "local.seeded-city" && item.title === title,
  );
describe("California city lodging returns including RV parks", () => {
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
      const rvPark = { ...hotel, naics: "721211" };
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
      expect(Boolean(find(rental, title))).toBe(scope.startsWith("all"));
      expect(Boolean(find(rvPark, title))).toBe(scope.endsWith("-rv"));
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
