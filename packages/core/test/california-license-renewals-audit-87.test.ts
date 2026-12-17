import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Rohnert Park",
    "Sonoma",
    "Obtain and renew a Rohnert Park business tax certificate",
    "Occupancy and Use Certificate",
    null,
  ],
  [
    "Belvedere",
    "Marin",
    "Obtain and renew a Belvedere business license",
    "sends notices by December 15",
    null,
  ],
  [
    "Cloverdale",
    "Sonoma",
    "Obtain and renew a Cloverdale business license",
    "ordinary annual tax payable January 1",
    "01-01",
  ],
  [
    "Gonzales",
    "Monterey",
    "Obtain and renew a Gonzales business license",
    "sets July 20 for ordinary renewal tax",
    "07-20",
  ],
  [
    "Greenfield",
    "Monterey",
    "Obtain and renew a Greenfield business license",
    "Quarterly and monthly classes have different dates",
    null,
  ],
  ["Marina", "Monterey", "Obtain and renew a Marina business license", "tax is due July 1", "07-01"],
  ["Soledad", "Monterey", "Obtain and renew a Soledad business license", "renew it and submit it", "06-30"],
  [
    "Mill Valley",
    "Marin",
    "Obtain and renew a Mill Valley business license",
    "prorated by the quarter",
    "07-01",
  ],
  [
    "San Anselmo",
    "Marin",
    "Obtain and renew a San Anselmo business license",
    "grace period for receiving payments",
    "01-01",
  ],
  [
    "Westmorland",
    "Imperial",
    "Check and apply for a Westmorland business license",
    "separate section for subcontractors",
    null,
  ],
] as const;
const asOf = "2026-12-11";
const lookup = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
describe("California local license forms and filing schedules", () => {
  it.each(cases)(
    "keeps the license in the applicable %s jurisdiction",
    (city, county, title, detail, date) => {
      const profile: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "541511" };
      const item = lookup(profile, title);
      expect(item).toMatchObject({
        jurisdiction: "city",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
      });
      if (city === "Westmorland") {
        expect(item?.kind).toBe("prompt");
      } else {
        expect(item?.kind).not.toBe("prompt");
      }
      expect(item?.description).toContain(detail);
      expect(localizeText(item!.title, es)).not.toBe(item!.title);
      expect(localizeText(item!.description, es)).not.toBe(item!.description);
      expect(lookup({ ...profile, inUnincorporatedArea: true }, title)).toBeUndefined();
      const events = buildCalendar(profile, { from: "2027-01-01", to: "2027-12-31" }).events.filter(
        (e) => e.title === title,
      );
      if (!date) {
        expect(item?.due).toBeUndefined();
      }
      expect(events.map((e) => e.date)).toEqual(date ? [`2027-${date}`] : []);
    },
  );
});
