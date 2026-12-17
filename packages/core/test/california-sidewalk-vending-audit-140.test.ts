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
  ["El Cajon", "San Diego", "Obtain and renew an El Cajon sidewalk vendor license", "12 months"],
  [
    "Imperial Beach",
    "San Diego",
    "Obtain an Imperial Beach sidewalk vendor permit",
    "location or sublocation",
  ],
  ["Poway", "San Diego", "Obtain a Poway sidewalk vendor permit", "permanent place of business"],
  ["Coronado", "San Diego", "Obtain a Coronado Sidewalk Vending Operations permit", "special-event vendors"],
  [
    "San Marcos",
    "San Diego",
    "Check the San Marcos right-of-way permit for stationary sidewalk vending",
    "for stationary setups",
  ],
  ["Dublin", "Alameda", "Obtain and renew a Dublin sidewalk vending permit", "Renew annually"],
  ["Signal Hill", "Los Angeles", "Obtain a Signal Hill sidewalk vending permit", "encroachment permit"],
  [
    "Culver City",
    "Los Angeles",
    "Obtain a Culver City sidewalk vending permit",
    "ordinary city business license",
  ],
  [
    "San Bruno",
    "San Mateo",
    "Obtain and renew a San Bruno sidewalk vending permit",
    "unless it shows an earlier expiration date",
  ],
  [
    "Buena Park",
    "Orange",
    "Obtain and renew a Buena Park sidewalk vendor permit",
    "at least 30 calendar days",
  ],
] as const;
const item = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.title === title);
const events = (p: BusinessProfile) => buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events;
const translated = (title: string, desc: string) => {
  expect(localizeText(title, es)).not.toBe(title);
  expect(localizeText(desc, es)).not.toBe(desc);
};

describe("California sidewalk vending jurisdiction and renewal rules (batch 140)", () => {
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

  it("keeps San Marcos stationary and does not make Poway’s regular certificate universal", () => {
    const sanMarcos = item(profile("San Marcos", "San Diego"), cities[4][2]);
    expect(sanMarcos?.description).toContain("not a general permit instruction for roaming vendors");
    const poway = item(profile("Poway", "San Diego"), cities[2][2]);
    expect(poway?.description).toContain("without a separate city business certificate unless");
    const signalHill = item(profile("Signal Hill", "Los Angeles"), cities[6][2]);
    expect(signalHill?.description).toContain("California law bars");
  });
});
