import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Del Mar",
    "San Diego",
    "Check Del Mar’s short-term rental waitlist",
    "https://www.delmar.ca.us/563/Short-Term-Rentals",
    "129-permit",
  ],
  [
    "Ventura",
    "Ventura",
    "Choose Ventura’s vacation rental or homestay permit",
    "https://www.cityofventura.ca.gov/1565/Short-Term-Vacation-Rentals",
    "homestay permit",
  ],
  [
    "Santa Barbara",
    "Santa Barbara",
    "Check Santa Barbara’s inland or coastal rental rules",
    "https://santabarbaraca.gov/STROD",
    "January 11, 2027",
  ],
  [
    "Pismo Beach",
    "San Luis Obispo",
    "Check Pismo Beach’s separate rental permit paths",
    "https://www.pismobeach.org/vrstr",
    "separate Vacation Rental",
  ],
  [
    "Morro Bay",
    "San Luis Obispo",
    "Check Morro Bay’s permit category and rules",
    "https://www.morrobayca.gov/1085/Short-Term-Vacation-Rentals",
    "175-foot",
  ],
  [
    "San Luis Obispo",
    "San Luis Obispo",
    "Check San Luis Obispo’s homestay permit",
    "https://www.slocity.org/services/how-do-i/apply-for/permits/permits-for-home-owners-and-renters",
    "owner-occupied",
  ],
  [
    "Grover Beach",
    "San Luis Obispo",
    "Obtain Grover Beach’s short-term rental permit",
    "https://www.groverbeach.org/506/Apply-for-STR",
    "less than 30 days",
  ],
  [
    "Carpinteria",
    "Santa Barbara",
    "Check Carpinteria’s vacation rental overlay",
    "https://carpinteriaca.gov/city-hall/administrative-services-finance/short-term-rental-information/",
    "Overlay District",
  ],
  [
    "Pacific Grove",
    "Monterey",
    "Check Pacific Grove’s short-term rental license",
    "https://ecode360.com/48183888",
    "Chapter 7.40",
  ],
  [
    "Paso Robles",
    "San Luis Obispo",
    "Obtain Paso Robles’ short-term rental permit",
    "https://www.prcity.com/847/Short-Term-Rentals",
    "non-hosted",
  ],
] as const;
const asOf = "2026-12-16";
const read = (p: BusinessProfile, title: string) =>
  evaluate({ ...p, isFormed: true }, { asOf }).items.find((x) => x.title === title);
it.each(cases)("includes %s’s city-specific rental approval", (city, county, title, url, marker) => {
  const p: BusinessProfile = { state: "CA", city, county, entityType: "llc", activities: ["vrbo"] };
  const item = read(p, title);
  expect(item).toMatchObject({
    jurisdiction: "city",
    ruleId: "local.seeded-city",
    frequency: "per_event",
    description: expect.stringContaining(marker),
    url: expect.arrayContaining([url]),
  });
  if (!item?.description) {
    throw new Error("Missing local rental guidance");
  }
  expect(item.nextDue).toBeUndefined();
  expect(localizeText(item.title, es)).not.toBe(item.title);
  expect(localizeText(item.description, es)).not.toBe(item.description);
  expect(read({ ...p, activities: ["hotel"], naics: "721110" }, title)).toBeUndefined();
  expect(read({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
  expect(planLaunch(p, { startDate: asOf }).steps.some((x) => x.item.title === title)).toBe(true);
  expect(buildCalendar(p, { from: asOf, to: "2027-12-31" }).events.some((x) => x.title === title)).toBe(
    false,
  );
});
