import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import { describe, expect, it } from "vitest";

// california-event-and-food-audit-155.test.ts
{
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
    [
      "Irvine",
      "Orange",
      "Check Irvine’s special event application lead time",
      "exactly 1,500 people",
      "event",
    ],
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
}

// california-event-and-food-audit-156.test.ts
{
  const asOf = "2026-12-12";
  const cases = [
    [
      "Costa Mesa",
      "Orange",
      "Check Costa Mesa’s special event filing window",
      "15 business days",
      "event",
      "city",
    ],
    [
      "Sacramento",
      "Sacramento",
      "Apply separately for a Sacramento public-space event",
      "at least 60 days",
      "event",
      "city",
    ],
    [
      "Sacramento",
      "Sacramento",
      "Check Sacramento’s event waste plan and diversion report",
      "within 60 days after",
      "waste",
      "city",
    ],
    [
      "Long Beach",
      "Los Angeles",
      "Use Long Beach’s temporary food permits for a community event",
      "each temporary food facility operator",
      "food",
      "city",
    ],
    [
      "Pasadena",
      "Los Angeles",
      "Start Pasadena’s public-property special event application early",
      "six to nine months",
      "event",
      "city",
    ],
    [
      "Bay Point",
      "Contra Costa",
      "File early for a temporary event in unincorporated Contra Costa",
      "at least 45 days",
      "uninc",
      "county",
    ],
    [
      "Los Angeles",
      "Los Angeles",
      "Check Los Angeles County’s community-event food permit or exemption",
      "at least 30 days",
      "food",
      "county",
    ],
    [
      "Riverside",
      "Riverside",
      "Choose Riverside County’s temporary food vendor permit",
      "separate annual",
      "vendor",
      "county",
    ],
    [
      "San Mateo",
      "San Mateo",
      "Consolidate San Mateo County temporary-event food applications",
      "one packet",
      "food",
      "county",
    ],
    [
      "Ventura",
      "Ventura",
      "Plan Ventura County temporary food applications 30 days ahead",
      "at least 30 days",
      "food",
      "county",
    ],
  ] as const;
  const profile = (city: string, county: string): BusinessProfile => ({
    state: "CA",
    city,
    county,
    entityType: "llc",
    naics: "541611",
    homeBased: true,
  });
  const find = (p: BusinessProfile, title: string) =>
    evaluate(p, { asOf }).items.find((item) => item.title === title);
  describe("California event and temporary food permits (batch 156)", () => {
    it.each(cases)(
      "scopes %s / %s to the indicated event, vendor or site",
      (city, county, title, detail, kind, scope) => {
        const unrelated = profile(city, county);
        const p: BusinessProfile = {
          ...unrelated,
          inUnincorporatedArea: kind === "uninc",
          activities: [
            kind === "food" || kind === "vendor"
              ? "food-booth"
              : kind === "waste"
                ? "large-paid-event"
                : "event-organizer",
          ],
        };
        const item = find(p, title);
        expect(item).toMatchObject({
          jurisdiction: scope,
          category: kind === "waste" ? "filing" : "permit",
          kind: "prompt",
          provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
        });
        expect(item?.description).toContain(detail);
        expect(item?.due).toBeUndefined();
        expect(localizeText(title, es)).not.toBe(title);
        expect(localizeText(item?.description ?? "", es)).not.toBe(item?.description);
        expect(find(unrelated, title)).toBeUndefined();
        expect(find({ ...p, city: "Redding", county: "Shasta" }, title)).toBeUndefined();
        if (scope === "city") {
          expect(find({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
        }
        if (kind === "uninc") {
          expect(find({ ...p, city: "Concord", inUnincorporatedArea: false }, title)).toBeUndefined();
        }
        expect(
          buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events.some(
            (event) => event.title === title,
          ),
        ).toBe(false);
      },
    );
    it("does not point independent city health jurisdictions to the LA County program", () => {
      const p = { ...profile("Los Angeles", "Los Angeles"), activities: ["food-booth"] };
      const title = "Check Los Angeles County’s community-event food permit or exemption";
      for (const city of ["Long Beach", "Pasadena", "Vernon"]) {
        expect(find({ ...p, city }, title)).toBeUndefined();
      }
      expect(find(p, title)).toBeDefined();
    });
    it("keeps Sacramento public-space, private entertainment, and waste filings separate", () => {
      const p = { ...profile("Sacramento", "Sacramento"), naics: "561920", activities: ["event-organizer"] };
      expect(find(p, "Apply separately for a Sacramento public-space event")).toBeDefined();
      expect(find(p, "Choose Sacramento’s permit for public entertainment")).toBeDefined();
      expect(find(p, "Check Sacramento’s event waste plan and diversion report")).toBeUndefined();
    });
  });
}
