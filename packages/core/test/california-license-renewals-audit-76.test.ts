import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";
const cases = [
  ["Lakewood", "Los Angeles", "Obtain a Lakewood business license or tax certificate", "June 30", "07-01"],
  [
    "La Mirada",
    "Los Angeles",
    "Review applicable local licenses and permits in La Mirada",
    "calendar quarter",
    "prompt",
  ],
  [
    "Commerce",
    "Los Angeles",
    "Obtain a Commerce business license or tax certificate",
    "within 15 days",
    "01-01",
  ],
  [
    "Hawaiian Gardens",
    "Los Angeles",
    "Check the Hawaiian Gardens business license rules",
    "December 31",
    "01-01",
  ],
  [
    "Maywood",
    "Los Angeles",
    "Obtain a Maywood business license or tax certificate",
    "later quarters",
    "01-01",
  ],
  ["Marysville", "Yuba", "Obtain a Marysville business license", "less than two months", "07-01"],
  ["Mount Shasta", "Siskiyou", "Obtain a Mount Shasta business license", "before July 1", "06-30"],
  [
    "Palos Verdes Estates",
    "Los Angeles",
    "Obtain a Palos Verdes Estates business license",
    "January 31",
    "01-31",
  ],
  ["Yountville", "Napa", "Obtain a Yountville business license", "July 1", "07-01"],
  [
    "Pasadena",
    "Los Angeles",
    "Obtain and renew the Pasadena business license tax",
    "business classification",
    "prompt",
  ],
] as const;
const asOf = "2026-12-11";
const getItem = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
describe("California city-specific license tax timing", () => {
  it.each(cases)("uses the local schedule for %s", (city, county, title, detail, schedule) => {
    const profile: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "541511" };
    const item = getItem(profile, title);
    expect(item).toMatchObject({
      jurisdiction: "city",
      provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
    });
    expect(item?.description).toContain(detail);
    expect(getItem({ ...profile, inUnincorporatedArea: true }, title)).toBeUndefined();
    const dates = buildCalendar(profile, { from: "2026-12-20", to: "2027-08-31" })
      .events.filter((event) => event.title === title)
      .map((event) => event.date);
    expect(dates).toEqual(schedule === "prompt" ? [] : [`2027-${schedule}`]);
  });
});
