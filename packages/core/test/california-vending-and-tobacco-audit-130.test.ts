import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-12";
const profile = (city: string, county: string): BusinessProfile => ({
  state: "CA",
  city,
  county,
  entityType: "llc",
  naics: "541611",
  inUnincorporatedArea: false,
});

const vendors = [
  ["Los Angeles", "Los Angeles", "Obtain a Los Angeles sidewalk and park vending permit", "StreetsLA"],
  [
    "Sacramento",
    "Sacramento",
    "Obtain a City of Sacramento sidewalk vending permit",
    "July 31 of the year after issuance",
  ],
  [
    "Oakland",
    "Alameda",
    "Get Oakland’s mobile vending permit for a sidewalk pushcart",
    "sidewalk café permit",
  ],
  ["Hayward", "Alameda", "Obtain a Hayward sidewalk vending permit", "one year from issuance"],
  ["San Carlos", "San Mateo", "Obtain a San Carlos sidewalk vending permit", "at least 30 days"],
] as const;
const retailers = [
  ["Pittsburg", "Contra Costa", "Obtain a Pittsburg tobacco retailer license", "grandfathered exception"],
  ["Albany", "Alameda", "Obtain an Albany tobacco retailer license", "one calendar year"],
  ["Union City", "Alameda", "Obtain a Union City tobacco retailer license", "qualifying transfers"],
  ["Guadalupe", "Santa Barbara", "Obtain a Guadalupe tobacco retailer license", "30 days before expiry"],
  ["Wildomar", "Riverside", "Obtain a Wildomar tobacco retailer license", "new owner or address"],
] as const;

const item = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.title === title);
const expectLocalized = (title: string, description: string) => {
  expect(localizeText(title, es)).not.toBe(title);
  expect(localizeText(description, es)).not.toBe(description);
};

describe("California local vending and tobacco permits (batch 130)", () => {
  it.each(vendors)(
    "only shows the %s sidewalk permit for sidewalk vending in city limits",
    (city, county, title, detail) => {
      const plain = profile(city, county);
      const sidewalk = { ...plain, activities: ["sidewalk-vending"] };
      const permit = item(sidewalk, title);
      if (!permit) {
        throw new Error(`Missing sidewalk vending permit for ${city}`);
      }
      expect(permit).toMatchObject({
        category: "permit",
        jurisdiction: "city",
        kind: "prompt",
        frequency: "once",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
      });
      expect(permit.description).toContain(detail);
      if (city === "Sacramento") {
        expect(permit.description).toContain("June 1–30");
      }
      if (city === "Hayward") {
        expect(permit.cost).toMatchObject({ basis: "free", amount: 0 });
      }
      expect(permit.url[0]).toMatch(/^https:\/\//);
      expect(permit.due).toBeUndefined();
      expectLocalized(title, permit.description);
      expect(item(plain, title)).toBeUndefined();
      expect(item({ ...sidewalk, activities: ["food-truck"] }, title)).toBeUndefined();
      expect(item({ ...sidewalk, inUnincorporatedArea: true }, title)).toBeUndefined();
      expect(
        buildCalendar(sidewalk, { from: "2027-01-01", to: "2027-12-31" }).events.some(
          (e) => e.title === title,
        ),
      ).toBe(false);
    },
  );

  it.each(retailers)(
    "keeps the %s tobacco license distinct from the state license",
    (city, county, title, detail) => {
      const plain = profile(city, county);
      const shop = { ...plain, naics: "459991" };
      const vape = { ...plain, activities: ["vape-retail"] };
      const license = item(shop, title);
      if (!license) {
        throw new Error(`Missing city tobacco license for ${city}`);
      }
      expect(license).toMatchObject({
        category: "license",
        jurisdiction: "city",
        kind: "prompt",
        frequency: "once",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
      });
      expect(license.description).toContain(detail);
      expect(license.due).toBeUndefined();
      expectLocalized(title, license.description);
      expect(item(vape, title)).toBeDefined();
      expect(item(shop, "Check California cigarette and tobacco retailer licensing")).toBeDefined();
      expect(item(plain, title)).toBeUndefined();
      expect(item({ ...shop, inUnincorporatedArea: true }, title)).toBeUndefined();
      expect(planLaunch(shop, { startDate: asOf }).steps.find((s) => s.item.title === title)?.phase).toBe(
        "license",
      );
      if (city === "Guadalupe") {
        expect(license.penalty).toMatchObject({ basis: "percent", rate: 50 });
      }
    },
  );
});
