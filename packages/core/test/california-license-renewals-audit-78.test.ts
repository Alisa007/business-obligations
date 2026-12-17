import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  ["South Lake Tahoe", "El Dorado", "Obtain a South Lake Tahoe business license", "prior 12 months", "07-01"],
  [
    "California City",
    "Kern",
    "Obtain and renew a California City business license",
    "after July 31",
    "07-01",
  ],
  ["Susanville", "Lassen", "Obtain a Susanville business license", "may qualify for proration", "01-01"],
  [
    "Atwater",
    "Merced",
    "Obtain a Atwater business license or tax certificate",
    "proof of an active state contractor license",
    null,
  ],
  [
    "Dinuba",
    "Tulare",
    "Obtain a Dinuba business license or tax certificate",
    "fixed-location businesses instead pay",
    null,
  ],
  ["Dunsmuir", "Siskiyou", "Obtain a Dunsmuir business license or tax certificate", "end of June", "06-30"],
  [
    "Firebaugh",
    "Fresno",
    "Obtain a Firebaugh business license or tax certificate",
    "prorated by quarter",
    null,
  ],
  [
    "King City",
    "Monterey",
    "Obtain a King City business license or tax certificate",
    "after 5 p.m. on January 31",
    "01-01",
  ],
  ["Kingsburg", "Fresno", "Check the Kingsburg business license rules", "$25 renewal charge", null],
  [
    "Orange Cove",
    "Fresno",
    "Obtain a Orange Cove business license or tax certificate",
    "certified statement",
    null,
  ],
] as const;
const asOf = "2026-12-11";
const lookup = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
describe("California municipal payment and registration timing", () => {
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
