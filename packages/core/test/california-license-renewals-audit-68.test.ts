import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";
const cases = [
  [
    "Gardena",
    "Los Angeles",
    "Check Gardena’s flat-fee or gross-revenue renewal cutoff",
    "two different",
    false,
  ],
  [
    "Carson",
    "Los Angeles",
    "Check Carson’s business license renewal month",
    "month your business started",
    false,
  ],
  [
    "Paramount",
    "Los Angeles",
    "Check Paramount’s business license renewal and payment dates",
    "renewal application",
    false,
  ],
  [
    "Culver City",
    "Los Angeles",
    "Check Culver City’s business tax notice and February delinquency cutoff",
    "last day of February",
    false,
  ],
  [
    "El Segundo",
    "Los Angeles",
    "Check El Segundo’s business tax registration date",
    "delinquent February 1",
    false,
  ],
  [
    "Hermosa Beach",
    "Los Angeles",
    "Check Hermosa Beach’s month-end business license expiration",
    "twelfth month",
    false,
  ],
  [
    "Glendale",
    "Los Angeles",
    "Renew Glendale’s business registration before it expires",
    "30 calendar days",
    true,
  ],
  [
    "Burbank",
    "Los Angeles",
    "Use Burbank’s new portal for business tax and license renewals",
    "December 1, 2026",
    true,
  ],
  [
    "Irwindale",
    "Los Angeles",
    "Check Irwindale’s occupancy permit before licensing",
    "before the business license",
    false,
  ],
  [
    "Redondo Beach",
    "Los Angeles",
    "Check Redondo Beach’s annual business license renewal quarter",
    "same quarter",
    false,
  ],
] as const;
const asOf = "2026-12-10";
const find = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
describe("California city licensing process and timing", () => {
  it.each(cases)("uses the verified city guidance for %s", (city, county, title, detail, keep) => {
    const p: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "541511" };
    const item = find(p, title);
    expect(item).toMatchObject({
      jurisdiction: "city",
      obligationType: "business_license",
      provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
    });
    expect(item?.description).toContain(detail);
    expect(find({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
    if (keep) {
      expect(item?.frequency).toBe("annual");
    } else {
      expect(item?.kind).toBe("prompt");
      expect(
        buildCalendar(p, { from: "2026-12-20", to: "2027-03-01" }).events.some(
          (event) => event.title === title,
        ),
      ).toBe(false);
    }
  });
});
