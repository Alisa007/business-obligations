import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";
const cases = [
  [
    "Covina",
    "Los Angeles",
    "Obtain and renew Covina’s annual business license",
    "December 31",
    "license",
    "0101",
  ],
  [
    "Highland",
    "San Bernardino",
    "Renew Highland’s existing business license on January 1",
    "existing businesses",
    "license",
    "0101",
  ],
  [
    "West Covina",
    "Los Angeles",
    "Check West Covina’s calendar-year business license renewal",
    "calendar year",
    "license",
    null,
  ],
  ["Chino", "San Bernardino", "Obtain and renew a Chino business license", "one year", "license", null],
  [
    "Chino Hills",
    "San Bernardino",
    "Check Chino Hills’ one-year business license renewal",
    "one-year",
    "license",
    null,
  ],
  [
    "Glendora",
    "Los Angeles",
    "Check Glendora’s anniversary-month business tax renewal",
    "anniversary month",
    "license",
    null,
  ],
  [
    "Duarte",
    "Los Angeles",
    "Check Duarte’s month-end business license expiration",
    "eleventh month",
    "license",
    null,
  ],
  [
    "Azusa",
    "Los Angeles",
    "Obtain and renew an Azusa business license",
    "anniversary month",
    "license",
    null,
  ],
  [
    "Colton",
    "San Bernardino",
    "Check Colton’s two business license renewal cycles",
    "September 1",
    "license",
    null,
  ],
  [
    "Sacramento",
    "Sacramento",
    "Keep Sacramento’s short-term rental occupancy register",
    "January, April, July and October",
    "str",
    null,
  ],
] as const;
const asOf = "2026-12-10";
const find = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
describe("California business-license renewals and the Sacramento rental register", () => {
  it.each(cases)("uses the verified reporting rule for %s", (city, county, title, detail, scope, day) => {
    const general: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "531110" };
    const p = scope === "str" ? { ...general, activities: ["short-term-rental"] } : general;
    const item = find(p, title);
    expect(item).toMatchObject({
      jurisdiction: "city",
      provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
    });
    expect(item?.description).toContain(detail);
    if (scope === "license") {
      expect(item?.obligationType).toBe("business_license");
      expect(find({ ...general, inUnincorporatedArea: true }, title)).toBeUndefined();
    } else {
      expect(find(general, title)).toBeUndefined();
      expect(find({ ...general, naics: "721110" }, title)).toBeUndefined();
    }
    const dates = buildCalendar(p, { from: "2026-12-20", to: "2027-01-31" })
      .events.filter((event) => event.title === title)
      .map((event) => event.date);
    if (day) {
      expect(dates).toEqual(["2027-01-01"]);
    } else {
      expect(item?.kind).toBe("prompt");
      expect(dates).toEqual([]);
    }
  });
});
