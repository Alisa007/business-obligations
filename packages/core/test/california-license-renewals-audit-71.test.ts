import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, nextDueDate, type BusinessProfile } from "../src";
const cases = [
  ["Fairfield", "Solano", "Renew a Fairfield business license", "new owner file a new application", "01-31"],
  ["Salinas", "Monterey", "Renew Salinas business license", "not the anniversary of issuance", "prompt"],
  [
    "Vallejo",
    "Solano",
    "Obtain and renew a Vallejo business license certificate",
    "affirm charitable status by July 1",
    "prompt",
  ],
  [
    "Santa Cruz",
    "Santa Cruz",
    "Obtain and renew a Santa Cruz business license",
    "twelve months after issuance",
    "anniversary",
  ],
  [
    "San Rafael",
    "Marin",
    "Check San Rafael’s renewal or new-application process",
    "change of ownership or a move",
    "prompt",
  ],
  ["Novato", "Marin", "Obtain and renew a Novato business license", "within 15 days", "01-31"],
  [
    "Watsonville",
    "Santa Cruz",
    "Check Watsonville’s license tax year and application route",
    "fixed annual basis",
    "prompt",
  ],
  ["Monterey", "Monterey", "Obtain and renew a Monterey business license", "paperwork by July 15", "07-01"],
  ["Benicia", "Solano", "Obtain and renew a Benicia business license", "annual statement", "03-31"],
  [
    "San Clemente",
    "Orange",
    "Obtain and renew a San Clemente business license",
    "one year from the issue date",
    "anniversary",
  ],
] as const;
const asOf = "2026-12-11";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
describe("California city license classifications and renewal deadlines", () => {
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
    if (schedule === "07-01" || schedule === "01-31" || schedule === "03-31") {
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
