import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, nextDueDate, type BusinessProfile } from "../src";
const cases = [
  [
    "Whittier",
    "Los Angeles",
    "Obtain a Whittier business license or tax certificate",
    "30 days after",
    "prompt",
  ],
  [
    "Montebello",
    "Los Angeles",
    "Obtain a Montebello business license or tax certificate",
    "anniversary",
    "anniversary",
  ],
  ["Bell", "Los Angeles", "Check the Bell business license rules", "60 days", "01-01"],
  ["Fairfax", "Marin", "Obtain and renew a Fairfax business license", "February 1", "01-01"],
  [
    "Adelanto",
    "San Bernardino",
    "Obtain a Adelanto business license or tax certificate",
    "30 days",
    "prompt",
  ],
  ["Tulare", "Tulare", "Obtain a Tulare business license or tax certificate", "July 1", "07-01"],
  ["Madera", "Madera", "Check the Madera business license rules", "invoice", "prompt"],
  ["Corcoran", "Kings", "Obtain a Corcoran business license", "January 1", "01-01"],
  ["Red Bluff", "Tehama", "Obtain a Red Bluff business license or tax certificate", "April 1", "01-01"],
  ["Santa Paula", "Ventura", "Obtain and renew a Santa Paula business license", "January 30", "01-01"],
] as const;
const asOf = "2026-12-11";
const getItem = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
describe("California annual local license schedules", () => {
  it.each(cases)("uses the separate city rule for %s", (city, county, title, detail, schedule) => {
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
    if (schedule === "prompt" || schedule === "anniversary") {
      expect(dates).toEqual([]);
    } else {
      expect(dates).toEqual([`2027-${schedule}`]);
    }
    if (schedule === "anniversary") {
      expect(item?.due).toBeDefined();
      if (item?.due) {
        expect(nextDueDate(item.due, { asOf, biennial: false, licenseIssuedOn: "2026-01-09" })).toBe(
          "2027-01-09",
        );
      }
    }
  });
});
