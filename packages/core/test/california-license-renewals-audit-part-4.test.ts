import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import { describe, expect, it } from "vitest";

// california-license-renewals-audit-90.test.ts
{
  const cases = [
    [
      "Oxnard",
      "Ventura",
      "Renew Oxnard business tax certificate",
      "first day of the account’s anniversary month",
      null,
    ],
    [
      "Thousand Oaks",
      "Ventura",
      "Renew Thousand Oaks business tax certificate",
      "standard annual tax is due January 1",
      "01-01",
    ],
    [
      "Huntington Park",
      "Los Angeles",
      "Obtain a Huntington Park business license or tax certificate",
      "within 30 days after expiry",
      null,
    ],
    [
      "Half Moon Bay",
      "San Mateo",
      "Obtain a Half Moon Bay business license or tax certificate",
      "Most licenses run October 1",
      null,
    ],
    [
      "Mammoth Lakes",
      "Mono",
      "Obtain a Mammoth Lakes Business Tax Certificate",
      "annual business tax is due January 2",
      "01-02",
    ],
    [
      "Burlingame",
      "San Mateo",
      "Obtain and renew a Burlingame business license",
      "renewal tax is due July 1",
      "07-01",
    ],
    ["Avalon", "Los Angeles", "Obtain and renew an Avalon business license", "quarterly schedule", null],
    [
      "Agoura Hills",
      "Los Angeles",
      "Obtain and renew an Agoura Hills business license",
      "written approval from the property owner",
      null,
    ],
  ] as const;
  const countyCases = [
    [
      "San Luis Obispo",
      "San Luis Obispo",
      "Check and renew a San Luis Obispo County business license",
      "the county’s zoning clearance",
      "541511",
    ],
    [
      "Santa Barbara",
      "Santa Barbara",
      "Check and file Santa Barbara County’s lodging tax return",
      "last day of the following month",
      "721110",
    ],
  ] as const;
  const asOf = "2026-12-11";
  const lookup = (profile: BusinessProfile, title: string) =>
    evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
  describe("California license renewals and unincorporated county rules", () => {
    it.each(cases)(
      "keeps the license in the applicable %s jurisdiction",
      (city, county, title, detail, date) => {
        const profile: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "541511" };
        const item = lookup(profile, title);
        expect(item).toMatchObject({
          jurisdiction: "city",
          provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
        });
        expect(item?.kind).not.toBe("prompt");
        expect(item?.description).toContain(detail);
        expect(localizeText(item!.title, es)).not.toBe(item!.title);
        expect(localizeText(item!.description, es)).not.toBe(item!.description);
        expect(lookup({ ...profile, inUnincorporatedArea: true }, title)).toBeUndefined();
        const events = buildCalendar(profile, { from: "2027-01-01", to: "2027-12-31" }).events.filter(
          (e) => e.title === title,
        );
        if (!date) {
          expect(item?.due).toBeUndefined();
        }
        expect(events.map((e) => e.date)).toEqual(date ? [`2027-${date}`] : []);
      },
    );

    it.each(countyCases)(
      "routes covered activity outside %s into its county checklist",
      (city, county, title, detail, naics) => {
        const profile: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics };
        const lookup = (p: BusinessProfile) =>
          evaluate(p, { asOf }).items.find((i) => i.ruleId === "local.seeded-county" && i.title === title);
        expect(lookup({ ...profile, inUnincorporatedArea: false })).toBeUndefined();
        expect(lookup(profile)).toBeUndefined();
        const incorporatedCities =
          county === "Santa Barbara"
            ? ["Buellton", "Carpinteria", "Goleta", "Guadalupe", "Lompoc", "Santa Maria", "Solvang"]
            : ["Arroyo Grande", "Atascadero", "Grover Beach", "Morro Bay", "Paso Robles", "Pismo Beach"];
        for (const incorporated of incorporatedCities) {
          expect(lookup({ ...profile, city: incorporated })).toBeUndefined();
        }
        const outside = { ...profile, inUnincorporatedArea: true };
        const item = lookup(outside);
        expect(item).toMatchObject({
          jurisdiction: "county",
          provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
        });
        expect(item?.description).toContain(detail);
        expect(item?.due).toBeUndefined();
        expect(localizeText(title, es)).not.toBe(title);
        expect(localizeText(item!.description, es)).not.toBe(item!.description);
        expect(
          buildCalendar(outside, { from: "2027-01-01", to: "2027-12-31" }).events.some(
            (e) => e.title === title,
          ),
        ).toBe(false);
        if (naics === "721110") {
          expect(lookup({ ...outside, naics: "541511" })).toBeUndefined();
        }
      },
    );
  });
}
