import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-17";
const cases = [
  ["Oakland", "Alameda", {}, "business-tax-certificate", "Measure C"],
  [
    "Tahoe City",
    "Placer",
    { inUnincorporatedArea: true, activities: ["short-term-rental"] },
    "placer-ca-str-pathway-319",
    "$304.17",
  ],
  ["Los Angeles", "Los Angeles", {}, "la.business-tax-registration", "MyTaxLA"],
  ["San Diego", "San Diego", { employeeCount: 2 }, "paid-sick-leave-check", "within one year"],
  ["Eureka", "Humboldt", { naics: "721110" }, "eureka-ca.city-lodging-tax-filing", "from 10% to 12%"],
  ["Gilroy", "Santa Clara", {}, "local-licenses", "$576"],
  ["Milpitas", "Santa Clara", {}, "business-license-renewal", "March 16, 2028"],
  ["Scotts Valley", "Santa Cruz", {}, "business-license", "$150"],
  [
    "Scotts Valley",
    "Santa Cruz",
    { naics: "721110" },
    "scotts-valley-ca.city-lodging-tax-filing",
    "from 11% to 13%",
  ],
  ["Garden Grove", "Orange", { naics: "721110", employeeCount: 3 }, "hotel-worker-safety", "January 1, 2027"],
] as const satisfies readonly (readonly [string, string, Partial<BusinessProfile>, string, string])[];

it.each(cases)("uses verified %s data for %s", (city, county, overrides, key, expected) => {
  const p: BusinessProfile = {
    state: "CA",
    city,
    county,
    entityType: "llc",
    isFormed: true,
    ...overrides,
  };
  const found = evaluate(p, { asOf }).items.find(
    (i) => i.description.includes(expected) && (i.jurisdiction === "city" || i.jurisdiction === "county"),
  );
  expect(found?.description).toContain(expected);
  expect(found?.url?.length).toBeGreaterThan(0);
  expect(localizeText(found!.description, es)).not.toBe(found?.description);
  if (key === "hotel-worker-safety") {
    expect(
      evaluate({ ...p, naics: undefined }, { asOf }).items.some((i) =>
        i.title.includes("Garden Grove hotel worker safety"),
      ),
    ).toBe(false);
    expect(
      buildCalendar(p, { from: asOf, to: "2028-12-31" }).events.some((e) => e.itemId === found?.id),
    ).toBe(false);
  }
});
