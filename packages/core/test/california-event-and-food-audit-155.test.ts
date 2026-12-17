import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const asOf = "2026-12-12";
const rows = [
  [
    "Lodi",
    "San Joaquin",
    "Get Lodi’s commercial move-in occupancy approval",
    "active or final permit for the tenant",
    "tenant",
  ],
  [
    "Culver City",
    "Los Angeles",
    "Submit Culver City special events for fire review",
    "larger than 400 square feet",
    "event",
  ],
  [
    "Anaheim",
    "Orange",
    "Check Anaheim’s fire permit for outdoor assembly and seasonal lots",
    "planned attendance above 1,000 people",
    "event",
  ],
  ["Irvine", "Orange", "Check Irvine’s special event application lead time", "exactly 1,500 people", "event"],
  [
    "Canyon Lake",
    "Riverside",
    "Get Canyon Lake’s fire operational permit for covered events",
    "detailed event plan",
    "event",
  ],
  [
    "San Francisco",
    "San Francisco",
    "Get a new San Francisco operational fire permit when covered operations change",
    "change in occupancy, operation, tenancy or ownership",
    "event",
  ],
  [
    "Elk Grove",
    "Sacramento",
    "Check Elk Grove’s temporary use permit for your event site",
    "not specifically licensed to host events",
    "event",
  ],
  [
    "Sacramento",
    "Sacramento",
    "Choose Sacramento’s permit for public entertainment",
    "occupancy of 299 or less",
    "event",
  ],
  [
    "Newport Beach",
    "Orange",
    "Check Newport Beach’s Level 3 special event filing cutoffs",
    "less than 90 calendar days ahead",
    "event",
  ],
] as const;
const item = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.title === title);
describe("Local entertainment, events and mobile food renewal (batch 155)", () => {
  it.each(rows)("returns the correct conditional approval in %s", (city, county, title, detail, key) => {
    const p: BusinessProfile = {
      state: "CA",
      city,
      county,
      entityType: "llc",
      homeBased: false,
      naics: key === "event" ? "561920" : "445110",
    };
    const i = item(p, title);
    expect(i).toMatchObject({
      jurisdiction: "city",
      category: "permit",
      kind: "prompt",
      provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
    });
    expect(i?.description).toContain(detail);
    expect(i?.due).toBeUndefined();
    expect(localizeText(title, es)).not.toBe(title);
    expect(localizeText(i?.description ?? "", es)).not.toBe(i?.description);
    expect(item({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
    expect(item({ ...p, city: "Redding", county: "Shasta" }, title)).toBeUndefined();
    if (key === "event") {
      expect(item({ ...p, naics: "541611" }, title)).toBeUndefined();
      expect(item({ ...p, naics: "541611", activities: ["event-organizer"] }, title)).toBeDefined();
    } else {
      expect(item({ ...p, homeBased: true }, title)).toBeUndefined();
    }
    expect(
      buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events.some((e) => e.title === title),
    ).toBe(false);
  });
  it("separates San Mateo County mobile food permit renewal from initial application or ownership transfer", () => {
    const p: BusinessProfile = {
      state: "CA",
      city: "San Mateo",
      county: "San Mateo",
      entityType: "llc",
      naics: "722330",
      activities: ["mobile-food"],
    };
    const title = "Renew San Mateo County’s mobile food permit online and schedule inspection";
    const i = item(p, title);
    expect(i).toMatchObject({
      jurisdiction: "county",
      category: "permit",
      kind: "prompt",
      provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
    });
    expect(i?.description).toContain("pay before scheduling");
    expect(i?.description).toContain("A change of owner");
    expect(localizeText(i?.description ?? "", es)).toContain("paga antes de programar");
    expect(item(p, "Check San Mateo County mobile food permit and prior-plan exception")).toBeDefined();
    expect(item({ ...p, city: "San Francisco", county: "San Francisco" }, title)).toBeUndefined();
    expect(
      buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events.some((e) => e.title === title),
    ).toBe(false);
  });
});
