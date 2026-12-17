import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Plymouth",
    "Amador",
    "File Plymouth’s quarterly city lodging tax return",
    "all",
    "shorter reporting period",
  ],
  [
    "Amador City",
    "Amador",
    "Check Amador City’s lodging tax filing period by receipts",
    "hotel",
    "prior-year gross receipts",
  ],
  [
    "Colfax",
    "Placer",
    "Check Colfax’s city lodging tax collection and filing",
    "all",
    "booking intermediaries",
  ],
  [
    "Susanville",
    "Lassen",
    "File Susanville’s quarterly city lodging tax return",
    "hotel",
    "when operations stop",
  ],
  [
    "Portola",
    "Plumas",
    "File Portola’s city short-term-rental lodging tax return",
    "rental",
    "distinguishes payment due",
  ],
  ["Avalon", "Los Angeles", "File Avalon’s monthly city lodging tax report", "all", "last business day"],
  [
    "Big Bear Lake",
    "San Bernardino",
    "File Big Bear Lake’s monthly lodging tax and tourism assessment",
    "all",
    "no rental income",
  ],
  [
    "Hermosa Beach",
    "Los Angeles",
    "File Hermosa Beach’s city lodging tax return",
    "all",
    "exemption paperwork",
  ],
  [
    "Manhattan Beach",
    "Los Angeles",
    "Check Manhattan Beach’s monthly hotel tax return and quarterly exception",
    "hotel",
    "prior approval",
  ],
  [
    "Calabasas",
    "Los Angeles",
    "File the Calabasas monthly city lodging tax return",
    "hotel",
    "different reporting period",
  ],
] as const;
const asOf = "2026-12-12";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find(
    (item) => item.ruleId === "local.seeded-city" && item.title === title,
  );
describe("California city lodging tax turnover and operator coverage", () => {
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
      const operator = scope === "rental" ? rental : hotel;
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
      expect(Boolean(find(hotel, title))).toBe(scope !== "rental");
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
