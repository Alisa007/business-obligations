import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const projects = [
  [
    "Palm Desert",
    "Riverside",
    "Check Palm Desert’s HPR rental permit cutoff",
    "https://ecode360.com/45674167",
    "HPR",
    false,
  ],
  [
    "La Quinta",
    "Riverside",
    "Check La Quinta’s new rental permit restrictions",
    "https://www.laquintaca.gov/residents/short-term-vacation-rentals",
    "25,000",
    false,
  ],
  [
    "Palm Springs",
    "Riverside",
    "Check Palm Springs’ neighborhood cap before applying",
    "https://www.palmspringsca.gov/government/departments/special-program-compliance/vacation-rentals/vacation-rental-density",
    "20%",
    false,
  ],
  [
    "Cathedral City",
    "Riverside",
    "Check Cathedral City’s restricted rental permit eligibility",
    "https://ecode360.com/43666944",
    "common-interest",
    false,
  ],
  [
    "Indian Wells",
    "Riverside",
    "Complete Indian Wells’ annual landscape courses",
    "https://www.indianwellsca.gov/how_do_i/business_licenses.php",
    "CVAG",
    true,
  ],
] as const;
const fees = [
  [
    "Pinole",
    "Contra Costa",
    "Obtain a Pinole business license or tax certificate",
    "https://www.pinole.gov/wp-content/uploads/2024/07/2025-Renewal-Fee-Schedule.pdf",
    "$176",
  ],
  [
    "Indian Wells",
    "Riverside",
    "Obtain a Indian Wells business license or tax certificate",
    "https://www.indianwellsca.gov/how_do_i/business_licenses.php",
    "$369.34",
  ],
] as const;
const links = [
  [
    "Taft",
    "Kern",
    "Obtain a Taft business license or tax certificate",
    "https://www.cityoftaft.ca.gov/5746/Business-Licenses",
  ],
  [
    "Firebaugh",
    "Fresno",
    "Obtain a Firebaugh business license or tax certificate",
    "https://firebaugh.org/2015ccrreport/",
  ],
  [
    "Big Bear Lake",
    "San Bernardino",
    "Obtain a Big Bear Lake business license or tax certificate",
    "https://bigbearlake.gov/images/DOWNLOADS/CITY_DEPARTMENTS/Vacationrentalprogram/Ordinance_No._2021-497_amending_Chapters_1.17_3.20_and_5.02.pdf#page=27",
  ],
] as const;
const asOf = "2026-12-16";
const profile = (city: string, county: string): BusinessProfile => ({
  state: "CA",
  city,
  county,
  entityType: "llc",
});
const read = (p: BusinessProfile, title: string) =>
  evaluate({ ...p, isFormed: true }, { asOf }).items.find((x) => x.title === title);

it.each(projects)(
  "shows %s's check only for the relevant city activity",
  (city, county, title, source, marker, landscape) => {
    const base = profile(city, county);
    const p: BusinessProfile = landscape
      ? { ...base, naics: "561730" }
      : { ...base, activities: ["short-term-rental"] };
    const item = read(p, title);
    expect(item).toMatchObject({
      jurisdiction: "city",
      frequency: "per_event",
      ruleId: "local.seeded-city",
      description: expect.stringContaining(marker),
      url: expect.arrayContaining([source]),
    });
    if (!item?.description) {
      throw new Error("Missing city check");
    }
    expect(item.nextDue).toBeUndefined();
    expect(localizeText(item.title, es)).not.toBe(item.title);
    expect(localizeText(item.description, es)).not.toBe(item.description);
    expect(read(base, title)).toBeUndefined();
    expect(read({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
    expect(planLaunch(p, { startDate: asOf }).steps.some((x) => x.item.title === title)).toBe(true);
    expect(buildCalendar(p, { from: asOf, to: "2027-12-31" }).events.some((x) => x.title === title)).toBe(
      false,
    );
  },
);

it.each(fees)("shows %s's dated fee with an official source", (city, county, title, source, amount) => {
  const item = read(profile(city, county), title);
  expect(item?.url).toContain(source);
  const note = item?.cost?.note;
  expect(note).toContain(amount);
  expect(note && localizeText(note, es)).not.toBe(note);
});

it.each(links)("uses %s's verified official licensing source", (city, county, title, source) => {
  expect(read(profile(city, county), title)?.url).toContain(source);
});
