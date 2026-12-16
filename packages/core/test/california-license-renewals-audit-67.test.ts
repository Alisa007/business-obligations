import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, nextDueDate, type BusinessProfile } from "../src";
const cases = [
  [
    "Baldwin Park",
    "Los Angeles",
    "Renew Baldwin Park’s business tax at the start of the anniversary month",
    "first day of the anniversary month",
    "month",
  ],
  [
    "Pico Rivera",
    "Los Angeles",
    "Renew Pico Rivera’s ordinary business license on its anniversary",
    "anniversary date",
    "anniversary",
  ],
  [
    "Monterey Park",
    "Los Angeles",
    "Check Monterey Park’s year-end business license renewal",
    "December",
    "prompt",
  ],
  [
    "Rosemead",
    "Los Angeles",
    "Use the right Rosemead business license or registration form",
    "Business Registration",
    "prompt",
  ],
  [
    "La Puente",
    "Los Angeles",
    "Check La Puente’s quarter-based annual business license term",
    "quarter",
    "prompt",
  ],
  [
    "Bell Gardens",
    "Los Angeles",
    "Check Bell Gardens’ assigned business license renewal cycle",
    "application filing date",
    "prompt",
  ],
  [
    "Alhambra",
    "Los Angeles",
    "Check Alhambra’s business license expiration and renewal payment",
    "first day of the month following expiration",
    "prompt",
  ],
  [
    "San Gabriel",
    "Los Angeles",
    "Renew San Gabriel’s annual business license on January 1",
    "December 31",
    "jan",
  ],
  [
    "Bellflower",
    "Los Angeles",
    "Renew Bellflower’s ordinary business license on its anniversary",
    "30 days",
    "anniversary",
  ],
  [
    "Norwalk",
    "Los Angeles",
    "Check Norwalk’s year-end city business license renewal",
    "December 31",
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
    const dates = buildCalendar(profile, { from: "2026-12-20", to: "2027-01-31" })
      .events.filter((event) => event.title === title)
      .map((event) => event.date);
    if (schedule === "jan") {
      expect(dates).toEqual(["2027-01-01"]);
    } else if (schedule === "anniversary" || schedule === "month") {
      if (!item?.due) {
        throw new Error("Expected license issue date anchor");
      }
      expect(dates).toEqual([]);
      expect(nextDueDate(item.due, { asOf, biennial: false, licenseIssuedOn: "2026-01-09" })).toBe(
        schedule === "month" ? "2027-01-01" : "2027-01-09",
      );
    } else {
      expect(item?.kind).toBe("prompt");
      expect(dates).toEqual([]);
    }
  });
});
