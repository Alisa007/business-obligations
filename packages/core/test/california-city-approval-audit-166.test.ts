import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-13";
const rows = [
  ["El Monte", "Los Angeles", "Get El Monte's Business Occupancy Permit", "zoning", "tenant improvements"],
  [
    "Pico Rivera",
    "Los Angeles",
    "Check Pico Rivera occupancy approval before opening or changing the business",
    "certificate_of_occupancy",
    "name-only change",
  ],
  [
    "Bell Gardens",
    "Los Angeles",
    "Submit the Bell Gardens business license zoning request",
    "zoning",
    "Compliance Request",
  ],
  [
    "Downey",
    "Los Angeles",
    "Get Downey zoning clearance for the business tax certificate",
    "zoning",
    "new or changed use",
  ],
  [
    "Bellflower",
    "Los Angeles",
    "Apply for Bellflower's home occupation permit",
    "home_occupation",
    "instead of the ordinary",
  ],
  [
    "Alhambra",
    "Los Angeles",
    "Get Alhambra zoning clearance before licensing the commercial site",
    "zoning",
    "shared space",
  ],
  [
    "Alhambra",
    "Los Angeles",
    "Apply for Alhambra's home occupation permit",
    "home_occupation",
    "Authorization of Use",
  ],
  [
    "Monterey Park",
    "Los Angeles",
    "Apply for Monterey Park's home occupation permit",
    "home_occupation",
    "office use",
  ],
  [
    "Rosemead",
    "Los Angeles",
    "Verify the Rosemead premises zoning before applying",
    "zoning",
    "before applying",
  ],
  [
    "Victorville",
    "San Bernardino",
    "Submit Victorville's signed residential business acknowledgement",
    "home_occupation",
    "signed Residential",
  ],
] as const;
const get = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf: date }).items.find((item) => item.title === title);

describe("California city approvals (batch 166)", () => {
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
