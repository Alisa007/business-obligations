import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Mission Viejo",
    "Orange",
    "File Mission Viejo’s quarterly city lodging tax",
    "all",
    "Use the city’s hotel or motel return, or its separate registration and payment portal for short-term rentals.",
  ],
  [
    "Turlock",
    "Stanislaus",
    "File Turlock’s city hotel tax return and payment",
    "hotel",
    "Report rents and remit the tax to the city Finance Office by the last day of the month after each calendar quarter, unless the Finance Director assigns a shorter period.",
  ],
  [
    "Ceres",
    "Stanislaus",
    "Check Ceres’ quarterly city hotel tax filing",
    "hotel",
    "The city code requires the operator to report rents and remit collected tax by the last day of the month after a calendar quarter, unless the city Tax Administrator sets a shorter period.",
  ],
  [
    "Glendora",
    "Los Angeles",
    "File Glendora’s quarterly city lodging tax return",
    "all",
    "Use the city’s HdL lodging portal for hotel and short-term rental returns.",
  ],
  [
    "La Verne",
    "Los Angeles",
    "File La Verne’s quarterly city hotel tax return",
    "hotel",
    "Report rents and remit the tax on the city Finance Officer’s form by the last day of the month following each calendar quarter, unless the Finance Officer assigns a shorter period.",
  ],
  [
    "Agoura Hills",
    "Los Angeles",
    "File Agoura Hills’ quarterly city hotel tax return",
    "hotel",
    "Use the city’s quarterly return.",
  ],
  [
    "Riverbank",
    "Stanislaus",
    "File Riverbank’s quarterly city hotel tax return",
    "hotel",
    "File and remit with the city Tax Administrator by the last day of the month following each calendar quarter unless a shorter reporting period is assigned.",
  ],
  [
    "Sanger",
    "Fresno",
    "File Sanger’s quarterly city hotel tax return",
    "hotel",
    "The city code sets quarterly remittances payable on the first day of the month after the quarter and delinquent after that month’s last day.",
  ],
  [
    "Redondo Beach",
    "Los Angeles",
    "Check Redondo Beach’s city hotel tax filing period",
    "hotel",
    "City staff report monthly hotel-tax billing for assessed hotels in the tourism district, where the district assessment is paid with the tax.",
  ],
  [
    "Yuba City",
    "Sutter",
    "File Yuba City’s hotel and motel surcharge return",
    "hotel",
    "File the city surcharge return and remit the amount collected by the last day of the month following the calendar quarter, unless the Director of Administrative Services sets a shorter period.",
  ],
] as const;
const asOf = "2026-12-12";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find(
    (item) => item.ruleId === "local.seeded-city" && item.title === title,
  );
describe("California city lodging returns and local filing schedules", () => {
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
      expect(Boolean(find(rental, title))).toBe(scope.startsWith("all"));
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
