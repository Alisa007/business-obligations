import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Beverly Hills",
    "Los Angeles",
    "File Beverly Hills’ monthly hotel tax return",
    "hotel",
    "Use the city’s HdL portal to file the monthly hotel tax return and remit the tax collected from guests.",
  ],
  [
    "Diamond Bar",
    "Los Angeles",
    "Use Diamond Bar’s monthly city hotel tax form",
    "hotel",
    "The city’s form uses a monthly reporting period and lists the 30th of the following month.",
  ],
  [
    "Lawndale",
    "Los Angeles",
    "File Lawndale’s quarterly city lodging tax return",
    "hotel",
    "Report rents and tax to the City Manager on the city’s form by the last day of the month after the quarter.",
  ],
  [
    "Santa Fe Springs",
    "Los Angeles",
    "File Santa Fe Springs’ quarterly city hotel tax return",
    "hotel",
    "Report rents and remit collected tax to the city by the last day of the month after each calendar quarter.",
  ],
  [
    "City Of Industry",
    "Los Angeles",
    "File the City of Industry hotel tax return",
    "hotel",
    "Report rents and pay the tax with the city return by the last day of the month after each calendar quarter, or after a different reporting period set by the city tax administrator.",
  ],
  [
    "Brawley",
    "Imperial",
    "Check Brawley’s commercial zoning before opening a hotel or motel",
    "hotelzone",
    "The city’s commercial use table marks transient hotels and motels as permitted in C-2 and C-3 and prohibited in C-P and C-1.",
  ],
  [
    "Walnut",
    "Los Angeles",
    "File Walnut’s quarterly city hotel tax return",
    "hotel",
    "Report rents and remit tax to the city by the last day of the month following each calendar quarter, unless the city tax administrator assigns a shorter period.",
  ],
  [
    "Waterford",
    "Stanislaus",
    "File Waterford’s city hotel tax return with the city clerk",
    "hotel",
    "Use the city clerk’s form to report rents and remit the tax by the last day of the month following the quarter, unless the clerk sets a shorter period.",
  ],
  [
    "Lynwood",
    "Los Angeles",
    "Check the approved Lynwood hotel tax before filing",
    "hotel",
    "Lynwood voters approved Measure L, establishing a 12% city tax on covered hotel and motel stays.",
  ],
  [
    "La Habra Heights",
    "Los Angeles",
    "Do not offer prohibited short-term dwelling rentals in La Habra Heights",
    "str",
    "The city prohibits offering or providing a dwelling, including part of a dwelling, for 30 consecutive calendar days or less in every zoning district.",
  ],
] as const;
const asOf = "2026-12-12";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find(
    (item) => item.ruleId === "local.seeded-city" && item.title === title,
  );
describe("California city lodging returns and dwelling rental restrictions", () => {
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
      const operator = scope === "str" ? rental : hotel;
      const item = find(operator, title);
      expect(item).toMatchObject({
        jurisdiction: "city",
        obligationType: scope === "hotel" ? "lodging_tax" : "zoning",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
      });
      expect(item?.description).toContain(detail);
      expect(localizeText(title, es)).not.toBe(title);
      expect(localizeText(item!.description, es)).not.toBe(item!.description);
      expect(find(apartment, title)).toBeUndefined();
      expect(Boolean(find(rental, title))).toBe(scope === "str");
      expect(Boolean(find(hotel, title))).toBe(scope !== "str");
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
