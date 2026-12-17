import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-12";
const profile = (city: string, county: string, inUnincorporatedArea = false): BusinessProfile => ({
  city,
  county,
  state: "CA",
  entityType: "llc",
  naics: "541611",
  activities: ["sidewalk-vending"],
  inUnincorporatedArea,
});
const cities = [
  [
    "Vallejo",
    "Solano",
    "Obtain and renew a Vallejo sidewalk vending permit",
    "annual permit and a city-issued badge",
  ],
  [
    "Bellflower",
    "Los Angeles",
    "Obtain and renew a Bellflower sidewalk vending permit",
    "12 months after issuance",
  ],
  [
    "Turlock",
    "Stanislaus",
    "Obtain and renew a Turlock sidewalk vending permit",
    "renewal at least 30 days before",
  ],
  [
    "Manteca",
    "San Joaquin",
    "Obtain a Manteca sidewalk vending permit",
    "additional Recreation Department approval",
  ],
  [
    "Merced",
    "Merced",
    "Obtain a City of Merced sidewalk vendor permit",
    "rather than the motor-vehicle vending rules",
  ],
  [
    "Lincoln",
    "Placer",
    "Obtain a Lincoln sidewalk vending permit",
    "both an initial sidewalk vending permit fee and a renewal fee",
  ],
  [
    "Modesto",
    "Stanislaus",
    "Obtain and renew a Modesto sidewalk vending permit",
    "not a substitute for the sidewalk permit",
  ],
  [
    "Rocklin",
    "Placer",
    "Obtain and renew a Rocklin sidewalk vending permit",
    "renewal at least 30 days before",
  ],
  [
    "Artesia",
    "Los Angeles",
    "Obtain and renew an Artesia sidewalk vending permit",
    "unless an earlier date is printed",
  ],
  [
    "Santa Rosa",
    "Sonoma",
    "Check Santa Rosa public-property food cart approvals",
    "separate exemption instructions",
  ],
] as const;
const item = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.title === title);
const events = (p: BusinessProfile) => buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events;
const translated = (title: string, desc: string) => {
  expect(localizeText(title, es)).not.toBe(title);
  expect(localizeText(desc, es)).not.toBe(desc);
};

describe("California sidewalk vending jurisdiction and renewal rules (batch 137)", () => {
  it.each(cities)("uses the dedicated %s sidewalk vendor route", (city, county, title, detail) => {
    const p = profile(city, county);
    const permit = item(p, title);
    if (!permit) {
      throw new Error(`Missing city vending permit for ${city}`);
    }
    expect(permit).toMatchObject({
      category: "permit",
      jurisdiction: "city",
      kind: "prompt",
      provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
    });
    expect(permit.verificationLevel).toBe(
      ["Lincoln", "Santa Rosa"].includes(city) ? "page_only" : "requirement",
    );
    expect(permit.description).toContain(detail);
    expect(permit.due).toBeUndefined();
    expect(permit.url[0]).toMatch(/^https:\/\//);
    translated(title, permit.description);
    expect(item({ ...p, city: "Sacramento", county: "Sacramento" }, title)).toBeUndefined();
    expect(item({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
    expect(item({ ...p, activities: ["food-truck"] }, title)).toBeUndefined();
    expect(item({ ...p, activities: [] }, title)).toBeUndefined();
    expect(events(p).some((e) => e.title === title)).toBe(false);
  });

  it("preserves the Artesia state-law guard and Santa Rosa's food-only distinction", () => {
    const artesia = item(
      profile("Artesia", "Los Angeles"),
      "Obtain and renew an Artesia sidewalk vending permit",
    );
    const santaRosa = item(
      profile("Santa Rosa", "Sonoma"),
      "Check Santa Rosa public-property food cart approvals",
    );
    expect(artesia?.description).toContain("current California law bars");
    expect(santaRosa?.description).toContain("If your sidewalk activity is selling food");
    expect(santaRosa?.description).toContain("does not establish a permit for merchandise-only vendors");
  });
});
