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
    "Alhambra",
    "Los Angeles",
    "Obtain an Alhambra sidewalk vending business license",
    "sidewalk vending business license",
  ],
  [
    "Cerritos",
    "Los Angeles",
    "Obtain and renew a Cerritos sidewalk vending permit",
    "both are valid for one year",
  ],
  [
    "Glendora",
    "Los Angeles",
    "Obtain a Glendora sidewalk vendor permit",
    "food trucks and other motorized vendors under a different code chapter",
  ],
  [
    "Azusa",
    "Los Angeles",
    "Use Azusa’s sidewalk vending permit process",
    "submit the business license application",
  ],
  ["San Dimas", "Los Angeles", "Obtain a San Dimas sidewalk vending permit", "permit applications chapter"],
  [
    "Claremont",
    "Los Angeles",
    "Obtain a Claremont sidewalk vendor permit",
    "Community Development Department",
  ],
  ["Norwalk", "Los Angeles", "Obtain and renew a Norwalk sidewalk vending permit", "qualifying event permit"],
  [
    "Santa Fe Springs",
    "Los Angeles",
    "Obtain a Santa Fe Springs sidewalk vending permit",
    "Business Operation Tax Certificate",
  ],
  [
    "Monterey Park",
    "Los Angeles",
    "Obtain and renew a Monterey Park sidewalk vending permit",
    "to the person, not the cart",
  ],
  [
    "Paramount",
    "Los Angeles",
    "Obtain a Paramount sidewalk vending permit",
    "not its separate motorized mobile food vendor forms",
  ],
] as const;
const item = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.title === title);
const events = (p: BusinessProfile) => buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events;
const translated = (title: string, desc: string) => {
  expect(localizeText(title, es)).not.toBe(title);
  expect(localizeText(desc, es)).not.toBe(desc);
};

describe("California sidewalk vending jurisdiction and renewal rules (batch 139)", () => {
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

  it("keeps the Monterey Park license on the person and the Norwalk renewal tied to issuance", () => {
    const city = (name: string) => profile(name, "Los Angeles");
    expect(
      item(city("Monterey Park"), "Obtain and renew a Monterey Park sidewalk vending permit")?.description,
    ).toContain("to the person, not the cart");
    expect(
      item(city("Norwalk"), "Obtain and renew a Norwalk sidewalk vending permit")?.description,
    ).toContain("anniversary of issuance");
    expect(
      item(city("Norwalk"), "Obtain and renew a Norwalk sidewalk vending permit")?.description,
    ).toContain("Public Works encroachment permit");
    expect(item(city("Paramount"), "Obtain a Paramount sidewalk vending permit")?.description).toContain(
      "at least 30 days before expiry",
    );
  });
});
