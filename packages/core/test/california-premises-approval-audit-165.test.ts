import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-13";
const rows = [
  [
    "Compton",
    "Los Angeles",
    "Check Compton's certificate of occupancy before a new license",
    "certificate_of_occupancy",
    "discretionary",
  ],
  [
    "South Gate",
    "Los Angeles",
    "Obtain South Gate occupancy approval before opening",
    "certificate_of_occupancy",
    "changes owners",
  ],
  [
    "Lynwood",
    "Los Angeles",
    "Arrange Lynwood's premises inspection for a new license",
    "certificate_of_occupancy",
    "not a routine renewal",
  ],
  [
    "Pomona",
    "Los Angeles",
    "Get Pomona zoning clearance before the business license",
    "zoning",
    "before a city business license",
  ],
  [
    "Banning",
    "Riverside",
    "Check Banning's inspection and occupancy path for your premises",
    "certificate_of_occupancy",
    "inspection record",
  ],
  [
    "Victorville",
    "San Bernardino",
    "Check Victorville occupancy approval and the shared-space exception",
    "certificate_of_occupancy",
    "shared-space exception",
  ],
  [
    "Temple City",
    "Los Angeles",
    "Use Temple City's home business license application",
    "home_occupation",
    "home business inspection",
  ],
  [
    "Beaumont",
    "Riverside",
    "Get a Beaumont home occupation permit before operating",
    "home_occupation",
    "site plan",
  ],
  [
    "Adelanto",
    "San Bernardino",
    "Obtain a one-time Adelanto home occupation permit",
    "home_occupation",
    "not require a separate recurring renewal",
  ],
  [
    "Barstow",
    "San Bernardino",
    "Obtain a Barstow home occupation permit for a city residence",
    "home_occupation",
    "incorporated Barstow",
  ],
] as const;
const get = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf: date }).items.find((item) => item.title === title);

describe("California premises approvals (batch 165)", () => {
  it.each(rows)("shows the official city workflow for %s", (city, county, title, obligationType, detail) => {
    const homeBased = obligationType === "home_occupation";
    const profile: BusinessProfile = {
      state: "CA",
      city,
      county,
      entityType: "llc",
      naics: "541511",
      homeBased,
    };
    const item = get(profile, title);
    expect(item).toMatchObject({
      jurisdiction: "city",
      obligationType,
      kind: "prompt",
      provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
    });
    expect(item?.description).toContain(detail);
    expect(localizeText(title, es)).not.toBe(title);
    expect(localizeText(item?.description ?? "", es)).not.toBe(item?.description);
    expect(get({ ...profile, city: "Los Angeles" }, title)).toBeUndefined();
    expect(get({ ...profile, homeBased: !homeBased }, title)).toBeUndefined();
    expect(get({ ...profile, inUnincorporatedArea: true }, title)).toBeUndefined();
    expect(
      buildCalendar(profile, { from: date, to: "2028-01-01" }).events.some((x) => x.title === title),
    ).toBe(false);
  });
});
