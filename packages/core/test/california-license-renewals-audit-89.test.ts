import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Simi Valley",
    "Ventura",
    "Obtain and renew a Simi Valley business tax certificate",
    "renewal and tax are due April 30",
    "04-30",
  ],
  ["Camarillo", "Ventura", "Obtain and renew a Camarillo business tax certificate", "OpenGov system", null],
  [
    "Arroyo Grande",
    "San Luis Obispo",
    "Obtain and renew an Arroyo Grande business license",
    "inspection before opening",
    "01-01",
  ],
  [
    "Carpinteria",
    "Santa Barbara",
    "Obtain and renew a Carpinteria business license",
    "certificate of occupancy form",
    "06-30",
  ],
  ["Fillmore", "Ventura", "Obtain and renew a Fillmore business license", "before the city can issue", null],
  [
    "Grover Beach",
    "San Luis Obispo",
    "Obtain and renew a Grover Beach business tax certificate",
    "county health permit before",
    "01-01",
  ],
  [
    "Ojai",
    "Ventura",
    "Obtain and renew an Ojai business license",
    "both an issuance-anniversary renewal rule",
    null,
  ],
  [
    "Paso Robles",
    "San Luis Obispo",
    "Obtain and renew a Paso Robles business license",
    "renewal statement is due June 30",
    "06-30",
  ],
  [
    "Port Hueneme",
    "Ventura",
    "Obtain and renew a Port Hueneme business license",
    "renew no later than July 31",
    null,
  ],
] as const;
const asOf = "2026-12-11";
const lookup = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
describe("Central Coast and Ventura business license routing and renewals", () => {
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

  it("treats Santa Barbara County licenses as a conditional unincorporated-area check", () => {
    const profile: BusinessProfile = {
      state: "CA",
      city: "Santa Barbara",
      county: "Santa Barbara",
      entityType: "llc",
      naics: "541511",
    };
    const title = "Check whether Santa Barbara County requires a business license";
    const find = (p: BusinessProfile) =>
      evaluate(p, { asOf }).items.find((i) => i.ruleId === "local.seeded-county" && i.title === title);
    expect(find({ ...profile, inUnincorporatedArea: false })).toBeUndefined();
    const outside = { ...profile, inUnincorporatedArea: true };
    const check = find(outside);
    expect(check).toMatchObject({
      jurisdiction: "county",
      kind: "prompt",
      provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
    });
    expect(check?.description).toContain("the county must verify zoning first");
    expect(check?.due).toBeUndefined();
    expect(localizeText(title, es)).not.toBe(title);
    expect(localizeText(check!.description, es)).not.toBe(check!.description);
    expect(
      buildCalendar(outside, { from: "2027-01-01", to: "2027-12-31" }).events.some(
        (event) => event.title === title,
      ),
    ).toBe(false);
  });
});
