import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, nextDueDate, type BusinessProfile } from "../src";
const cases = [
  [
    "Moreno Valley",
    "Riverside",
    "Check Moreno Valley’s license term and renewal deadline",
    "day after expiration",
    "prompt",
  ],
  ["Menifee", "Riverside", "Renew a Menifee business license", "Sun City", "12-31"],
  [
    "Canyon Lake",
    "Riverside",
    "Renew Canyon Lake’s business license by December 31",
    "new application",
    "12-31",
  ],
  ["Calimesa", "Riverside", "Use Calimesa’s OpenGov renewal process", "renewal question", "prompt"],
  ["Norco", "Riverside", "Pay Norco’s regular annual business license tax by July 31", "June 30", "07-31"],
  [
    "Apple Valley",
    "San Bernardino",
    "Renew Apple Valley’s business license on its anniversary",
    "anniversary of its effective date",
    "anniversary",
  ],
  [
    "Perris",
    "Riverside",
    "Renew the Perris business license before it expires",
    "expiration shown",
    "prompt",
  ],
  [
    "San Jacinto",
    "Riverside",
    "Renew San Jacinto’s ordinary annual business license",
    "one calendar year",
    "anniversary",
  ],
  [
    "Lake Elsinore",
    "Riverside",
    "Check Lake Elsinore’s business license renewal and late charges",
    "15th",
    "prompt",
  ],
  [
    "Eastvale",
    "Riverside",
    "Renew Eastvale’s business registration at its month-end expiration",
    "end of the month",
    "prompt",
  ],
] as const;
const asOf = "2026-12-10";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
describe("California business license renewal and applicability corrections", () => {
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
    if (schedule === "12-31" || schedule === "07-31") {
      expect(dates).toEqual([schedule === "12-31" ? "2026-12-31" : "2027-07-31"]);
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
