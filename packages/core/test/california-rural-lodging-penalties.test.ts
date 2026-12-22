import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-22";
const year = { from: "2027-01-01", to: "2027-12-31" };
function lodging(city: string, county: string): BusinessProfile {
  return {
    state: "CA",
    city,
    county,
    entityType: "llc",
    isFormed: true,
    inUnincorporatedArea: true,
    activities: ["lodging", "short-term-rental"],
    naics: "721110",
  };
}

it.each([
  [
    "Alpine",
    "Markleeville",
    "File Alpine County’s quarterly lodging tax",
    "each additional 30 days",
    "up to 50%",
    "hasta el 50%",
  ],
  [
    "Colusa",
    "Arbuckle",
    "File Colusa County’s quarterly lodging tax",
    "after 30 days",
    "0.5%",
    "0.5% mensual",
  ],
  [
    "Lassen",
    "Janesville",
    "File Lassen County’s quarterly lodging tax",
    "after 30 days",
    "1% of tax per month or fraction",
    "1% mensual o por fracción",
  ],
  [
    "Plumas",
    "Quincy",
    "File Plumas’s quarterly lodging tax",
    "after 30 days",
    "first day of the month of delinquency",
    "primer día del mes de mora",
  ],
  [
    "Sierra",
    "Downieville",
    "File Sierra County’s quarterly lodging tax",
    "after 30 days",
    "1% of tax per month or fraction",
    "1% mensual o por fracción",
  ],
  [
    "Tehama",
    "Los Molinos",
    "File Tehama County’s quarterly lodging tax online",
    "after 30 days",
    "0.5% of tax per month",
    "0.5% mensual sobre el impuesto",
  ],
  [
    "Trinity",
    "Weaverville",
    "File Trinity County’s quarterly lodging tax return",
    "after 30 days",
    "0.5%",
    "0.5% mensual",
  ],
  ["Tuolumne", "Groveland", "File Tuolumne’s quarterly lodging tax", "after 30 days", "0.5%", "0.5% mensual"],
  [
    "Yuba",
    "Olivehurst",
    "File Yuba County’s quarterly lodging tax",
    "after 30 days",
    "including penalties",
    "incluidas las multas",
  ],
  [
    "Mariposa",
    "Mariposa",
    "File Mariposa County lodging tax monthly",
    "last day of the second month",
    "actual collection costs",
    "costo real de cobro",
  ],
] as const)(
  "preserves the unincorporated lodging scope and localized late terms in %s",
  (county, city, title, trigger, detail, spanish) => {
    const profile = lodging(city, county);
    const result = evaluate(profile, { asOf });
    const item = result.items.find((entry) => entry.title === title);
    expect(item?.penalty?.note).toContain("10%");
    expect(item?.penalty?.note).toContain(trigger);
    expect(item?.penalty?.note).toContain(detail);
    expect(localize(result, es).items.find((row) => row.id === item?.id)?.penalty?.note).toContain(spanish);
    expect(
      evaluate({ ...profile, inUnincorporatedArea: false }, { asOf }).items.some(
        (entry) => entry.title === title,
      ),
    ).toBe(false);
    expect(
      evaluate({ ...profile, activities: [], naics: "541511" }, { asOf }).items.some(
        (entry) => entry.title === title,
      ),
    ).toBe(false);
    expect(buildCalendar(profile, year).events.some((event) => event.title === title)).toBe(false);
  },
);
