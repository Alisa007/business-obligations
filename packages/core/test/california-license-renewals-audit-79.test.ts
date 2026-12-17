import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Fort Bragg",
    "Mendocino",
    "Obtain a Fort Bragg business license or tax certificate",
    "February 28",
    "02-28",
  ],
  ["Lakeport", "Lake", "Obtain a Lakeport business license or tax certificate", "5 p.m. on July 31", "07-31"],
  [
    "Point Arena",
    "Mendocino",
    "Obtain a Point Arena business license or tax certificate",
    "3 p.m. on January 31",
    "01-31",
  ],
  ["Fortuna", "Humboldt", "Obtain a Fortuna business license or tax certificate", "after 30 days", "07-01"],
  [
    "Trinidad",
    "Humboldt",
    "Obtain a Trinidad business license or tax certificate",
    "signed or sworn renewal statement",
    "07-01",
  ],
  ["Weed", "Siskiyou", "Obtain a Weed business license or tax certificate", "delinquent 30 days", "02-01"],
  [
    "Ukiah",
    "Mendocino",
    "Check the Ukiah business license rules",
    "Flat-rate licenses are paid at application",
    null,
  ],
  [
    "Blue Lake",
    "Humboldt",
    "Check the Blue Lake business license rules",
    "may qualify for proration",
    "01-01",
  ],
  [
    "Willows",
    "Glenn",
    "Obtain a Willows business license or tax certificate",
    "starting in March or later",
    "01-01",
  ],
  [
    "Portola",
    "Plumas",
    "Obtain a Portola business license or tax certificate",
    "businesses based elsewhere",
    null,
  ],
] as const;
const asOf = "2026-12-11";
const lookup = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
describe("Northern California city license timing and scope", () => {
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
      expect(localizeText(item!.description, es)).not.toBe(item!.description);
      expect(lookup({ ...profile, inUnincorporatedArea: true }, title)).toBeUndefined();
      const events = buildCalendar(profile, { from: "2027-01-01", to: "2027-12-31" }).events.filter(
        (e) => e.title === title,
      );
      expect(events.map((e) => e.date)).toEqual(date ? [`2027-${date}`] : []);
    },
  );
});
