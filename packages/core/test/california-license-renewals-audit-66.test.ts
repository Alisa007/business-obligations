import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, nextDueDate, type BusinessProfile } from "../src";
const cases = [
  [
    "South Pasadena",
    "Los Angeles",
    "Renew the South Pasadena business license on the correct cycle",
    "vending machines",
    "prompt",
  ],
  [
    "Monrovia",
    "Los Angeles",
    "Check Monrovia’s in-town and out-of-town license terms",
    "one-month",
    "prompt",
  ],
  [
    "Hesperia",
    "San Bernardino",
    "Renew the Hesperia business license and check lapse rules",
    "less than one year",
    "keep",
  ],
  [
    "Redlands",
    "San Bernardino",
    "Check Redlands’ annual or semiannual license fee dates",
    "July 1",
    "prompt",
  ],
  [
    "La Verne",
    "Los Angeles",
    "Renew La Verne’s ordinary business license tax on January 1",
    "31 days",
    "jan",
  ],
  [
    "San Dimas",
    "Los Angeles",
    "Renew San Dimas’ ordinary business license on its anniversary",
    "anniversary date",
    "anniversary",
  ],
  [
    "Claremont",
    "Los Angeles",
    "Renew Claremont’s business tax certificate before it expires",
    "no general grace period",
    "prompt",
  ],
  [
    "Diamond Bar",
    "Los Angeles",
    "Check Diamond Bar’s business license renewal or fee exemption",
    "still register",
    "prompt",
  ],
  [
    "Montclair",
    "San Bernardino",
    "Obtain and renew a Montclair business license",
    "issue date",
    "anniversary",
  ],
  [
    "Yucaipa",
    "San Bernardino",
    "Check whether Yucaipa’s limited business licensing applies",
    "does not require a general",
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
    } else if (schedule === "anniversary" || schedule === "keep") {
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
    if (city === "Yucaipa") {
      expect(evaluate(profile, { asOf }).items.some((i) => i.ruleId === "local.business-license")).toBe(
        false,
      );
    }
  });
});
