import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Yorba Linda",
    "Orange",
    "Obtain and renew a Yorba Linda business license",
    "penalty-free only before September 1",
    null,
  ],
  [
    "Clearlake",
    "Lake",
    "Obtain and renew a Clearlake business license",
    "no longer processes paper applications",
    "09-30",
  ],
  [
    "Eureka",
    "Humboldt",
    "Obtain and renew a Eureka business license",
    "signed under penalty of perjury",
    null,
  ],
  [
    "Rialto",
    "San Bernardino",
    "Obtain and renew a Rialto business license",
    "after the original payment date",
    null,
  ],
  ["Imperial", "Imperial", "Obtain an Imperial city business license", "notify the city in writing", null],
  [
    "Rio Vista",
    "Solano",
    "Obtain and renew a Rio Vista business license",
    "annual fire inspection fee",
    null,
  ],
  [
    "Winters",
    "Yolo",
    "Obtain and renew a Winters business license",
    "not on the anniversary day itself",
    null,
  ],
  [
    "Coachella",
    "Riverside",
    "Obtain and renew a Coachella business license",
    "annual license tax is due January 1",
    null,
  ],
  [
    "Orland",
    "Glenn",
    "Obtain and renew an Orland business license",
    "January 31 is the delinquency date",
    "01-01",
  ],
  [
    "Upland",
    "San Bernardino",
    "Obtain and renew an Upland business license tax certificate",
    "tax-exempt nonprofits must obtain a certificate",
    null,
  ],
] as const;
const asOf = "2026-12-11";
const lookup = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
describe("California city license renewal timing and prerequisites", () => {
  it.each(cases)(
    "keeps the license in the applicable %s jurisdiction",
    (city, county, title, detail, date) => {
      const profile: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "541511" };
      const item = lookup(profile, title);
      expect(item).toMatchObject({
        jurisdiction: "city",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
      });
      expect(item?.kind).not.toBe("prompt");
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
