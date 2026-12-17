import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Brentwood",
    "Contra Costa",
    "Obtain and renew a Brentwood business tax certificate",
    "last day of the following month",
    null,
  ],
  [
    "Oakley",
    "Contra Costa",
    "Obtain and renew an Oakley business license",
    "does not automatically close inactive accounts",
    null,
  ],
  ["Dixon", "Solano", "Obtain and renew a Dixon business license", "processing penalty after 60 days", null],
  [
    "Suisun City",
    "Solano",
    "Obtain and renew a Suisun City business license",
    "delinquent at 5 p.m. on January 31",
    "01-01",
  ],
  [
    "Pleasant Hill",
    "Contra Costa",
    "Obtain and renew a Pleasant Hill business license",
    "another annual date",
    null,
  ],
  [
    "Rancho Cordova",
    "Sacramento",
    "Obtain and renew a Rancho Cordova general business license",
    "including fees, by the expiration",
    null,
  ],
  [
    "West Sacramento",
    "Yolo",
    "Obtain and renew a West Sacramento business license",
    "remainder of the calendar quarter",
    null,
  ],
  [
    "Elk Grove",
    "Sacramento",
    "Obtain and renew an Elk Grove business license",
    "complete another background check",
    null,
  ],
  [
    "Citrus Heights",
    "Sacramento",
    "Obtain and renew a Citrus Heights business license",
    "expire one year from issuance",
    null,
  ],
  [
    "Los Altos Hills",
    "Santa Clara",
    "Obtain and renew a Town of Los Altos Hills business license",
    "first business day of January",
    null,
  ],
] as const;
const asOf = "2026-12-11";
const lookup = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
describe("California city license expiration, renewal and delinquency", () => {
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
