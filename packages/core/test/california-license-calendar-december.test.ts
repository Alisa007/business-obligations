import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

function profile(city: string, county: string, inputs: Partial<BusinessProfile> = {}): BusinessProfile {
  return {
    city,
    county,
    state: "CA",
    entityType: "llc",
    isFormed: true,
    formationDate: "2025-04-12",
    inUnincorporatedArea: false,
    ...inputs,
  };
}
const asOf = "2026-12-20";
const window = { from: "2027-01-01", to: "2027-12-31" };

it.each([
  [
    "Manhattan Beach",
    "Los Angeles",
    "Obtain and renew a Manhattan Beach business license",
    "2027-04-30",
    "30 de abril",
  ],
  ["Lawndale", "Los Angeles", "Obtain and renew a Lawndale business license", "2027-01-01", "1 de enero"],
  ["Bishop", "Inyo", "Obtain and renew a Bishop business license", "2027-12-31", "31 de diciembre"],
  ["Atwater", "Merced", "Obtain a Atwater business license or tax certificate", "2027-07-01", "1 de julio"],
] as const)("dates the ordinary annual renewal in %s", (city, county, id, ymd, translation) => {
  const p = profile(city, county);
  const result = evaluate(p, { asOf });
  expect(result.items.find((item) => item.title === id)?.due).toBeDefined();
  expect(
    localize(result, es).items.find((item) => item.id === result.items.find((row) => row.title === id)?.id)
      ?.description,
  ).toContain(translation);
  const events = buildCalendar(p, window).events;
  const title = result.items.find((item) => item.title === id)!.title;
  expect(events.filter((event) => event.title === title)).toHaveLength(1);
  expect(toICS(events.filter((event) => event.title === title))).toContain(ymd.replaceAll("-", ""));
});

it.each([
  ["Livingston", "Merced", "Obtain and renew a Livingston business license", {}, "July 1", "1 de julio"],
  [
    "Pinole",
    "Contra Costa",
    "Update Pinole rental enrollment and keep the inspection certificate current",
    { activities: ["residential-rental"] },
    "five business days",
    "cinco días hábiles",
  ],
  [
    "Rancho Palos Verdes",
    "Los Angeles",
    "Confirm the city filing period for Rancho Palos Verdes hotel lodging tax",
    { naics: "721110" },
    "13% on December 25",
    "13% el 25 de diciembre",
  ],
  [
    "Madera",
    "Madera",
    "Obtain a Madera County business license for an unincorporated location",
    { inUnincorporatedArea: true },
    "August 31",
    "31 de agosto",
  ],
] as const)(
  "shows scoped details in English and Spanish for %s",
  (city, county, id, inputs, enText, esText) => {
    const { activities, ...remaining } = inputs as Partial<BusinessProfile>;
    const p = profile(city, county, { ...remaining, ...(activities ? { activities: [...activities] } : {}) });
    const result = evaluate(p, { asOf });
    const item = result.items.find((row) => row.title === id);
    expect(item?.description).toContain(enText);
    expect(localize(result, es).items.find((row) => row.id === item?.id)?.description).toContain(esText);
    expect(buildCalendar(p, window).events.some((event) => event.title === item?.title)).toBe(false);
  },
);

it.each([
  ["Merced", "Merced", "Renew a City of Merced business license in Civic Access", "25%", "30 días"],
  ["Ridgecrest", "Kern", "Obtain and renew a Ridgecrest business license", "another 90%", "otro 90%"],
] as const)(
  "shows the city-specific penalty, not a county schedule, in %s",
  (city, county, id, enText, esText) => {
    const result = evaluate(profile(city, county), { asOf });
    expect(result.items.find((item) => item.title === id)?.penalty?.note).toContain(enText);
    expect(
      localize(result, es).items.find((item) => item.id === result.items.find((row) => row.title === id)?.id)
        ?.penalty?.note,
    ).toContain(esText);
  },
);
