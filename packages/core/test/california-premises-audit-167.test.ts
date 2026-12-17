import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-13";
const rows = [
  [
    "Monterey Park",
    "Los Angeles",
    "Submit Monterey Park zoning clearance for your new commercial site",
    "zoning",
    "license-only pathway",
  ],
  [
    "Downey",
    "Los Angeles",
    "Use Downey's home occupation business registration path",
    "home_occupation",
    "proof of residence",
  ],
  [
    "La Puente",
    "Los Angeles",
    "Use La Puente's home occupation business permit pathway",
    "home_occupation",
    "Statement of Intended Use",
  ],
  [
    "Whittier",
    "Los Angeles",
    "Get Whittier Planning approval for a home business",
    "home_occupation",
    "as well as",
  ],
  [
    "South El Monte",
    "Los Angeles",
    "Obtain South El Monte occupancy approval for a local commercial site",
    "certificate_of_occupancy",
    "along with",
  ],
  [
    "San Gabriel",
    "Los Angeles",
    "Arrange San Gabriel occupancy clearance and inspection before opening",
    "certificate_of_occupancy",
    "temporary business license",
  ],
  [
    "Pico Rivera",
    "Los Angeles",
    "Get Pico Rivera home occupation approval and the business license",
    "home_occupation",
    "does not take effect",
  ],
  [
    "Montebello",
    "Los Angeles",
    "Check Montebello occupancy approval for a new commercial tenant",
    "certificate_of_occupancy",
    "distinct from",
  ],
  [
    "Duarte",
    "Los Angeles",
    "Obtain Duarte zoning clearance before a new or modified license",
    "zoning",
    "new or modified",
  ],
  [
    "Norwalk",
    "Los Angeles",
    "Complete Norwalk's site reviews before license issuance",
    "zoning",
    "substantial risk",
  ],
] as const;
const get = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf: date }).items.find((item) => item.title === title);

describe("California premises approvals (batch 167)", () => {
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
