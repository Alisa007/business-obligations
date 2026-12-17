import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Rocklin",
    "Placer",
    "Choose Rocklin’s hotel or vacation rental tax return",
    "all",
    "quarterly hotel returns",
  ],
  [
    "Petaluma",
    "Sonoma",
    "File Petaluma’s monthly city lodging tax return",
    "all",
    "unincorporated Sonoma County program",
  ],
  [
    "Rohnert Park",
    "Sonoma",
    "Check Rohnert Park’s monthly city lodging tax return",
    "hotel",
    "immediately on closure",
  ],
  [
    "Auburn",
    "Placer",
    "Check Auburn’s city lodging return for hotels and short-term rentals",
    "all",
    "alternative cutoffs",
  ],
  [
    "Loomis",
    "Placer",
    "Confirm Loomis’s town hotel tax filing cutoff",
    "hotel",
    "both the quarter close and the month after it",
  ],
  [
    "Sebastopol",
    "Sonoma",
    "Use Sebastopol’s city lodging return and check the tourism form",
    "hotel",
    "sold or suspended",
  ],
  [
    "Colma",
    "San Mateo",
    "File Colma’s town lodging tax return even if no tax is due",
    "hotel",
    "no tax was due or collected",
  ],
  [
    "Cotati",
    "Sonoma",
    "Check Cotati’s city filing period and tourism assessment",
    "hotel",
    "quarterly default",
  ],
  [
    "Healdsburg",
    "Sonoma",
    "Check Healdsburg’s monthly lodging tax and tourism assessment deadline",
    "hotel",
    "prior-business-day cutoff",
  ],
  [
    "Windsor",
    "Sonoma",
    "File Windsor’s monthly town lodging tax and reconcile platform receipts",
    "all",
    "cleaning fees",
  ],
] as const;
const asOf = "2026-12-12";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find(
    (item) => item.ruleId === "local.seeded-city" && item.title === title,
  );
describe("Placer, San Mateo and Sonoma County cities lodging tax filing coverage", () => {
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
