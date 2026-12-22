import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-22";
const year = { from: "2027-01-01", to: "2027-12-31" };
const cases = [
  [
    "Monterey",
    "Carmel Valley",
    "File the Monterey County transient occupancy tax return",
    "If unpaid past 30 days",
    "1.5%",
    "interés simple",
  ],
  [
    "Placer",
    "Tahoe City",
    "File the Placer County transient occupancy tax return",
    "after 30 days",
    "1.5%",
    "1.5% mensual",
  ],
  [
    "Riverside",
    "Idyllwild",
    "File the Riverside County transient occupancy tax return",
    "first day of the month after delinquency began",
    "0.5%",
    "primer día del mes siguiente",
  ],
  [
    "Santa Barbara",
    "Isla Vista",
    "Check and file Santa Barbara County’s lodging tax return",
    "after 30 days",
    "0.5%",
    "0.5% mensual",
  ],
  [
    "Solano",
    "Green Valley",
    "File the Solano County transient occupancy tax return",
    "after 30 days",
    "0.5%",
    "0.5% mensual",
  ],
  [
    "Tulare",
    "Three Rivers",
    "File the Tulare County transient occupancy tax return",
    "last day of the second month after quarter-end",
    "0.5%",
    "último día del segundo mes",
  ],
  [
    "Yolo",
    "Esparto",
    "File the Yolo County lodging tax return for an unincorporated location",
    "after 30 days",
    "0.5%",
    "0.5% mensual",
  ],
  [
    "San Bernardino",
    "Joshua Tree",
    "Check San Bernardino County's quarterly lodging tax return",
    "after 30 days",
    "0.5%",
    "0.5% mensual",
  ],
  [
    "Madera",
    "Oakhurst",
    "File Madera County lodging tax for an unincorporated location",
    "after 30 days",
    "1.5%",
    "1.5% mensual",
  ],
] as const;

function lodging(city: string, county: string): BusinessProfile {
  return {
    state: "CA",
    city,
    county,
    entityType: "llc",
    isFormed: true,
    inUnincorporatedArea: true,
    activities: ["lodging"],
    naics: "721110",
  };
}

it.each(cases)(
  "reports localized statutory timing for unincorporated %s only",
  (county, city, title, trigger, interest, translated) => {
    const profile = lodging(city, county);
    const result = evaluate(profile, { asOf });
    const item = result.items.find((row) => row.title === title);
    expect(item?.penalty?.note).toContain(trigger);
    expect(item?.penalty?.note).toContain(interest);
    expect(item?.penalty?.note).toContain("10%");
    const spanish = localize(result, es).items.find((row) => row.id === item?.id);
    expect(spanish?.penalty?.note).toContain(translated);
    expect(
      evaluate({ ...profile, inUnincorporatedArea: false }, { asOf }).items.some(
        (row) => row.title === title,
      ),
    ).toBe(false);
    expect(
      evaluate({ ...profile, activities: [], naics: "541511" }, { asOf }).items.some(
        (row) => row.title === title,
      ),
    ).toBe(false);
  },
);

it("keeps the Monterey quarterly filing calendar distinct from penalty timing", () => {
  const title = "File the Monterey County transient occupancy tax return";
  const events = buildCalendar(lodging("Carmel Valley", "Monterey"), year).events.filter(
    (event) => event.title === title,
  );
  expect(events).toHaveLength(4);
  const ics = toICS(events);
  for (const date of ["20270131", "20270430", "20270731", "20271031"]) {
    expect(ics).toContain(date);
  }
});

it("states the ordinary Tulare due date without inventing an assigned calendar", () => {
  const profile = lodging("Three Rivers", "Tulare");
  const title = "File the Tulare County transient occupancy tax return";
  const result = evaluate(profile, { asOf });
  expect(result.items.find((item) => item.title === title)?.description).toContain(
    "last day of the month after each quarter",
  );
  expect(buildCalendar(profile, year).events.some((event) => event.title === title)).toBe(false);
});

it("keeps Duarte's account-specific date separate from the monthly late penalty", () => {
  const profile: BusinessProfile = {
    state: "CA",
    county: "Los Angeles",
    city: "Duarte",
    entityType: "llc",
    isFormed: true,
    inUnincorporatedArea: false,
  };
  const result = evaluate(profile, { asOf });
  const title = "Check Duarte’s month-end business license expiration";
  const item = result.items.find((entry) => entry.title === title);
  expect(item?.description).toContain("last day of the eleventh month");
  expect(item?.penalty?.note).toContain("tenth day of each month");
  expect(item?.penalty?.note).toContain("up to 50%");
  expect(localize(result, es).items.find((row) => row.id === item?.id)?.penalty?.note).toContain("día 10");
  expect(buildCalendar(profile, year).events.some((event) => event.title === title)).toBe(false);
});
