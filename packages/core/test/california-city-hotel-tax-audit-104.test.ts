import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  ["Wildomar", "Riverside", "File Wildomar’s quarterly hotel lodging tax return", "hotel", "shorter period"],
  [
    "Murrieta",
    "Riverside",
    "Check Murrieta’s last-working-day deadline for hotel lodging tax",
    "hotel",
    "last working day",
  ],
  [
    "Desert Hot Springs",
    "Riverside",
    "File Desert Hot Springs’ monthly city lodging tax return",
    "all",
    "no tax was collected",
  ],
  [
    "Coachella",
    "Riverside",
    "File Coachella’s quarterly short-term rental lodging tax return",
    "str",
    "even if no tax is due",
  ],
  [
    "Indian Wells",
    "Riverside",
    "Check Indian Wells’ lodging tax schedule for your residential rental permit",
    "str",
    "unrestricted permit",
  ],
  [
    "La Quinta",
    "Riverside",
    "File La Quinta’s monthly lodging tax return for vacation rentals",
    "str",
    "zero-reporting",
  ],
  [
    "Santa Ana",
    "Orange",
    "File Santa Ana’s monthly Hotel Visitors’ Tax return",
    "hotel",
    "calendar-month reporting",
  ],
  ["Selma", "Fresno", "Use Selma’s quarterly city hotel lodging tax return", "hotel", "becomes delinquent"],
  [
    "Firebaugh",
    "Fresno",
    "Check Firebaugh’s quarterly hotel tax return and payment dates",
    "hotel",
    "payment due on the first day",
  ],
  [
    "Kerman",
    "Fresno",
    "Confirm the reporting month on Kerman’s city hotel lodging tax return",
    "hotel",
    "wording about which month",
  ],
] as const;
const asOf = "2026-12-11";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find(
    (item) => item.ruleId === "local.seeded-city" && item.title === title,
  );
describe("Riverside, Orange, and Fresno county cities lodging tax filing coverage", () => {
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
      expect(Boolean(find(hotel, title))).toBe(scope !== "str");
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
