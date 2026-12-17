import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, nextDueDate, type BusinessProfile } from "../src";
const cases = [
  [
    "Compton",
    "Los Angeles",
    "Check Compton’s business license tax and renewal dates",
    "day after it expires",
    "prompt",
  ],
  [
    "South Gate",
    "Los Angeles",
    "Check South Gate’s business license tax schedule",
    "contractors and catering vehicles",
    "prompt",
  ],
  [
    "Lynwood",
    "Los Angeles",
    "Check Lynwood’s license renewal and delinquency dates",
    "delinquent February 15",
    "prompt",
  ],
  [
    "Temple City",
    "Los Angeles",
    "Check Temple City’s business license renewal schedule",
    "ordinary annual licenses from January 1",
    "prompt",
  ],
  [
    "Arcadia",
    "Los Angeles",
    "Renew Arcadia’s annual business license at the printed expiration",
    "last day of the twelfth month",
    "prompt",
  ],
  ["Pomona", "Los Angeles", "Hold a Pomona business license", "end of the assigned quarter", "prompt"],
  ["Banning", "Riverside", "Obtain and renew a Banning business license", "original opening month", "prompt"],
  [
    "Beaumont",
    "Riverside",
    "Obtain a Beaumont business license or tax certificate",
    "license year ends June 30",
    "07-01",
  ],
  [
    "Victorville",
    "San Bernardino",
    "Obtain and renew a Victorville business license",
    "expiration shown on the license",
    "anniversary",
  ],
  [
    "Needles",
    "San Bernardino",
    "Obtain and renew a Needles business license",
    "different renewal forms",
    "07-01",
  ],
] as const;
const asOf = "2026-12-11";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
describe("California city license term and renewal process", () => {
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
    const dates = buildCalendar(profile, { from: "2026-12-20", to: "2027-07-31" })
      .events.filter((event) => event.title === title)
      .map((event) => event.date);
    if (schedule === "07-01") {
      expect(dates).toEqual(["2027-07-01"]);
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
