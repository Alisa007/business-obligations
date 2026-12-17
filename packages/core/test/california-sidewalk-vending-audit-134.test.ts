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
    "Aliso Viejo",
    "Orange",
    "Obtain and renew an Aliso Viejo sidewalk vending permit",
    "unless it lists an earlier date",
  ],
  ["Costa Mesa", "Orange", "Obtain a Costa Mesa sidewalk vendor permit", "expires 12 months after issuance"],
  [
    "Fullerton",
    "Orange",
    "Obtain a Fullerton sidewalk vendor certificate of operation",
    "up to 60 days before expiration",
  ],
  [
    "Huntington Beach",
    "Orange",
    "Obtain a Huntington Beach sidewalk vending permit",
    "W-2 employees need their own sidewalk vendor permit",
  ],
  [
    "Newport Beach",
    "Orange",
    "Obtain a Newport Beach sidewalk vending permit",
    "unless you maintain a permanent place of business",
  ],
  [
    "Burbank",
    "Los Angeles",
    "Obtain and renew a Burbank sidewalk vending license",
    "no later than 30 calendar days before expiration",
  ],
  ["Downey", "Los Angeles", "Obtain a Downey sidewalk vending permit", "unless it states an earlier date"],
  [
    "South Gate",
    "Los Angeles",
    "Obtain and renew a South Gate sidewalk vending permit",
    "submit a new application",
  ],
  [
    "Simi Valley",
    "Ventura",
    "Obtain a Simi Valley sidewalk vending permit",
    "different location or route information",
  ],
  ["Moorpark", "Ventura", "Obtain a Moorpark sidewalk vending permit", "can issue a shorter term"],
] as const;
const item = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.title === title);
const events = (p: BusinessProfile) => buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events;
const translated = (title: string, desc: string) => {
  expect(localizeText(title, es)).not.toBe(title);
  expect(localizeText(desc, es)).not.toBe(desc);
};

describe("California sidewalk vending jurisdiction and renewal rules (batch 134)", () => {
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
    expect(item({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
    expect(item({ ...p, activities: ["food-truck"] }, title)).toBeUndefined();
    expect(item({ ...p, activities: [] }, title)).toBeUndefined();
    expect(events(p).some((e) => e.title === title)).toBe(false);
  });

  it("states the Newport Beach exception on both licenses without inventing a renewal date", () => {
    const p = profile("Newport Beach", "Orange");
    const title = "Obtain and renew a Newport Beach business license";
    const ordinary = item(p, title);
    if (!ordinary) {
      throw new Error("Missing Newport Beach ordinary business license");
    }
    expect(ordinary.description).toContain("unless you maintain a permanent place of business");
    expect(ordinary.url).toContain("https://ecode360.com/50709299");
    expect(localizeText(ordinary.description, es)).toContain("establecimiento permanente");
    expect(events(p).some((x) => x.title === title)).toBe(false);
  });
});
