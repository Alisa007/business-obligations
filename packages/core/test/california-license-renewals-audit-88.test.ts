import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Atascadero",
    "San Luis Obispo",
    "Obtain and renew an Atascadero business tax certificate",
    "first day of business after expiry",
    null,
  ],
  [
    "San Luis Obispo",
    "San Luis Obispo",
    "Obtain and renew a City of San Luis Obispo business license",
    "ordinary license renews July 1",
    "07-01",
  ],
  [
    "Lompoc",
    "Santa Barbara",
    "Obtain and renew a Lompoc business tax certificate",
    "Annual tax is due July 1",
    "07-01",
  ],
  [
    "Santa Barbara",
    "Santa Barbara",
    "Obtain and renew a Santa Barbara business tax certificate",
    "expire December 31",
    null,
  ],
  [
    "Goleta",
    "Santa Barbara",
    "Obtain and renew a Goleta business license",
    "including some six-month licenses",
    null,
  ],
  [
    "Morro Bay",
    "San Luis Obispo",
    "Check and renew a Morro Bay business tax certificate",
    "first day of the month after",
    null,
  ],
  [
    "Pismo Beach",
    "San Luis Obispo",
    "Obtain and renew a Pismo Beach business tax certificate",
    "first-year payment is due on the first day",
    "10-01",
  ],
  [
    "Guadalupe",
    "Santa Barbara",
    "Obtain and renew a Guadalupe business license",
    "minimum of half the annual fee",
    "07-01",
  ],
  [
    "Santa Maria",
    "Santa Barbara",
    "Obtain and renew a Santa Maria business license",
    "first day of the tenth month",
    null,
  ],
  [
    "Moorpark",
    "Ventura",
    "Obtain and renew a Moorpark business registration",
    "30 calendar days before",
    null,
  ],
] as const;
const asOf = "2026-12-11";
const lookup = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
describe("Central Coast and Ventura city license renewal rules", () => {
  it.each(cases)(
    "keeps the license in the applicable %s jurisdiction",
    (city, county, title, detail, date) => {
      const profile: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "541511" };
      const item = lookup(profile, title);
      expect(item).toMatchObject({
        jurisdiction: "city",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
      });
      if (city === "Morro Bay") {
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
