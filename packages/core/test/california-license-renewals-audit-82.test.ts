import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  ["Corning", "Tehama", "Obtain and renew a Corning business license", "July 1 through June 30", null],
  ["Gridley", "Butte", "Obtain and renew a Gridley business license", "due January 2", "01-02"],
  [
    "Colusa",
    "Colusa",
    "Obtain and renew a City of Colusa business license",
    "preceding calendar year's receipts",
    null,
  ],
  ["Willits", "Mendocino", "Obtain a Willits business license", "occupancy standards", null],
  ["Mendota", "Fresno", "Obtain and renew a Mendota business license", "written fire clearance", null],
  ["Yreka", "Siskiyou", "Obtain and renew a Yreka business license", "not received before April 1", "01-01"],
  ["Rocklin", "Placer", "Obtain and renew a Rocklin business license", "up to 30 days before", null],
  [
    "Lincoln",
    "Placer",
    "Obtain and renew a Lincoln business license",
    "within 30 days of the license expiration date",
    null,
  ],
  ["Loomis", "Placer", "Obtain and renew a Loomis business license", "sworn statement", null],
  ["Wheatland", "Yuba", "Obtain and renew a Wheatland business license", "up to three years", null],
] as const;
const asOf = "2026-12-11";
const lookup = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
describe("Northern and Central California city license renewals", () => {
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
