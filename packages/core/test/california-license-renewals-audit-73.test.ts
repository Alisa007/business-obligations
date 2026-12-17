import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";
const cases = [
  ["Healdsburg", "Sonoma", "Obtain a Healdsburg business license or tax certificate", "July 1", "07-01"],
  ["Cotati", "Sonoma", "Obtain a Cotati business license or tax certificate", "January 1", "01-01"],
  ["Sonoma", "Sonoma", "Obtain a Sonoma business license or tax certificate", "January 1", "01-01"],
  ["Larkspur", "Marin", "Obtain and renew a Larkspur business license", "January 31", "01-31"],
  ["Corte Madera", "Marin", "Obtain and renew a Corte Madera business license", "January 1", "01-01"],
  ["Ross", "Marin", "Obtain a Ross business license or tax certificate", "calendar year", "01-01"],
  [
    "Sausalito",
    "Marin",
    "Obtain and renew a Sausalito business license",
    "postmarked by January 31",
    "01-01",
  ],
  ["Pittsburg", "Contra Costa", "Check the Pittsburg business license rules", "January 31", "01-01"],
  ["Galt", "Sacramento", "Check the Galt business license rules", "January 1", "01-01"],
  ["Sebastopol", "Sonoma", "Obtain and renew a Sebastopol business license", "30 days", "01-01"],
] as const;
const asOf = "2026-12-11";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
describe("California municipal annual tax dates and renewal cutoffs", () => {
  it.each(cases)("uses the city rule for %s", (city, county, title, detail, schedule) => {
    const profile: BusinessProfile = {
      state: "CA",
      city,
      county,
      entityType: "llc",
      naics: "541511",
    };
    const item = find(profile, title);
    expect(item).toMatchObject({
      jurisdiction: "city",
      obligationType: "business_license",
      provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
    });
    expect(item?.description).toContain(detail);
    expect(find({ ...profile, inUnincorporatedArea: true }, title)).toBeUndefined();
    const dates = buildCalendar(profile, { from: "2026-12-20", to: "2027-08-31" })
      .events.filter((event) => event.title === title)
      .map((event) => event.date);
    expect(dates).toEqual([`2027-${schedule}`]);
  });
});
