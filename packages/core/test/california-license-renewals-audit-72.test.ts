import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, nextDueDate, type BusinessProfile } from "../src";
const cases = [
  [
    "Santa Rosa",
    "Sonoma",
    "Obtain and renew a Santa Rosa business tax certificate",
    "end of February",
    "01-01",
  ],
  [
    "Laguna Beach",
    "Orange",
    "Obtain and renew a Laguna Beach business license",
    "last day of the month",
    "prompt",
  ],
  [
    "Placentia",
    "Orange",
    "Check Placentia’s business license expiration by tax category",
    "gross-receipts licenses",
    "prompt",
  ],
  ["Los Alamitos", "Orange", "Obtain and renew a Los Alamitos business license", "due August 1", "08-01"],
  [
    "Huntington Beach",
    "Orange",
    "Obtain and renew a Huntington Beach business license",
    "first day of the issue month",
    "prompt",
  ],
  [
    "Buena Park",
    "Orange",
    "Review applicable local licenses and permits in Buena Park",
    "same assigned quarter",
    "prompt",
  ],
  [
    "Napa",
    "Napa",
    "Check Napa’s business license tax schedule",
    "fixed-fee licenses are payable January 1",
    "prompt",
  ],
  [
    "Newport Beach",
    "Orange",
    "Obtain and renew a Newport Beach business license",
    "twelve months from the date of issuance",
    "anniversary",
  ],
  [
    "Petaluma",
    "Sonoma",
    "Review applicable local licenses and permits in Petaluma",
    "renewal payment is due March 1",
    "03-01",
  ],
  [
    "Westminster",
    "Orange",
    "Check the Westminster business license rules",
    "one year after the start date",
    "prompt",
  ],
] as const;
const asOf = "2026-12-11";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
describe("California city ordinary and classified renewal dates", () => {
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
    if (schedule === "01-01" || schedule === "08-01" || schedule === "03-01") {
      expect(dates).toEqual([`2027-${schedule}`]);
    } else if (schedule === "anniversary") {
      if (!item?.due) {
        throw new Error("Expected license issue date anchor");
      }
      expect(dates).toEqual([]);
      expect(nextDueDate(item.due, { asOf, biennial: false, licenseIssuedOn: "2026-01-09" })).toBe(
        "2027-01-09",
      );
    } else {
      expect(item?.kind).toBe("prompt");
      expect(dates).toEqual([]);
    }
  });
});
