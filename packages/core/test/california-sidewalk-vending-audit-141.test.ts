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
    "Garden Grove",
    "Orange",
    "Obtain and renew a Garden Grove sidewalk vending permit",
    "one year after issuance",
  ],
  [
    "Burlingame",
    "San Mateo",
    "Obtain and renew a Burlingame sidewalk vendor permit",
    "12 months after issuance",
  ],
  ["Hemet", "Riverside", "Obtain and renew a Hemet sidewalk vending permit", "six-month permit"],
  ["La Habra", "Orange", "Obtain a La Habra sidewalk vendor permit", "one vending receptacle"],
  [
    "Beaumont",
    "Riverside",
    "Use Beaumont’s sidewalk vending permit and license process",
    "Start with the city business license application",
  ],
  [
    "San Jacinto",
    "Riverside",
    "Obtain and renew a San Jacinto sidewalk vending permit",
    "unless it shows an earlier date",
  ],
  [
    "Placentia",
    "Orange",
    "Obtain and renew a Placentia sidewalk vendor permit",
    "even if someone else with a permit owns the cart",
  ],
  [
    "Adelanto",
    "San Bernardino",
    "Obtain and renew an Adelanto sidewalk vending permit",
    "one vendor at a time",
  ],
  [
    "Stanton",
    "Orange",
    "Obtain and renew a Stanton sidewalk vending permit",
    "if the permit shows an earlier expiry",
  ],
  [
    "San Francisco",
    "San Francisco",
    "Obtain a San Francisco Public Works street vendor permit",
    "nonmotorized vending of merchandise or prepackaged food or drink",
  ],
] as const;
const item = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.title === title);
const events = (p: BusinessProfile) => buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events;
const translated = (title: string, desc: string) => {
  expect(localizeText(title, es)).not.toBe(title);
  expect(localizeText(desc, es)).not.toBe(desc);
};

describe("California sidewalk vending jurisdiction and renewal rules (batch 141)", () => {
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

  it("keeps the local renewal terms and scope distinct", () => {
    expect(item(profile("Garden Grove", "Orange"), cities[0][2])?.description).toContain(
      "city business license",
    );
    expect(item(profile("Hemet", "Riverside"), cities[2][2])?.description).toContain("six-month permit");
    expect(item(profile("La Habra", "Orange"), cities[3][2])?.description).toContain(
      "permanent place of business",
    );
    expect(item(profile("San Francisco", "San Francisco"), cities[9][2])?.description).toContain(
      "park or Port property",
    );
  });
});
