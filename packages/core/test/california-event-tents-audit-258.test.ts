import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const cases = [
  [
    "Los Angeles",
    "Los Angeles",
    "lafd-event-tent",
    "Check LAFD approval for temporary special-event tents",
    "https://dbs.lacity.gov/services/inspection/temporary-special-events/temporary-special-event-permits",
  ],
  [
    "San Francisco",
    "San Francisco",
    "sf-event-tent",
    "Check San Francisco’s combined fire permit for event tents",
    "https://sf-fire.org/media/3856#page=1",
  ],
  [
    "Woodland",
    "Yolo",
    "woodland-event-tent",
    "Check Woodland’s temporary tent permit and inspection",
    "https://www.cityofwoodland.gov/1467/Tent-Permitting-and-Inspections",
  ],
  [
    "Newport Beach",
    "Orange",
    "newport-beach-event-tent",
    "Check Newport Beach’s special-event fire permit for tents",
    "https://newportbeachca.gov/government/departments/fire/fire-prevention-division/fire-special-event-permits",
  ],
  [
    "Salinas",
    "Monterey",
    "salinas-event-tent",
    "Check Salinas Fire’s temporary tent and canopy permit",
    "https://www.salinas.gov/files/sharedassets/city/v/1/fire-department/documents/tents_and_canopies-fire-permit-guidelines.pdf",
  ],
  [
    "Beverly Hills",
    "Los Angeles",
    "beverly-hills-event-tent",
    "Check Beverly Hills’s separate Fire Department tent application",
    "https://www.beverlyhills.org/519/Special-Fire-Permits-Applications",
  ],
  [
    "Alameda",
    "Alameda",
    "alameda-event-tent",
    "Check Alameda’s separate or bundled event tent permit",
    "https://www.alamedaca.gov/Departments/Planning-Building-and-Transportation/Permit-Center/Special-Event-Permit",
  ],
  [
    "Del Mar",
    "San Diego",
    "del-mar-event-tent",
    "Check Del Mar’s site-specific temporary tent permit",
    "https://www.delmar.ca.us/963/TentCanopy-Permits",
  ],
  [
    "Benicia",
    "Solano",
    "benicia-event-tent",
    "Check Benicia’s tent permit for events serving the public",
    "https://www.ci.benicia.ca.us/index.asp?DE=64A7716B-94ED-4938-989D-7E521B0C6C6A&SEC=9136E522-F650-4B59-9766-1BF840AB82E9&Type=B_BASIC",
  ],
  [
    "Cupertino",
    "Santa Clara",
    "cupertino-event-tent",
    "Check County Fire’s special-event tent review in Cupertino",
    "https://www.sccfd.org/fire-prevention/plan-submittals/",
  ],
] as const;

const asOf = "2026-12-15";
it.each(cases)("provides %s’s local event tent route", (city, county, key, title, url) => {
  const profile: BusinessProfile = {
    state: "CA",
    city,
    county,
    entityType: "llc",
    activities: ["temporary-event-tent"],
  };
  const read = (p: BusinessProfile) => evaluate(p, { asOf }).items;
  const match = (p: BusinessProfile) => read(p).find((item) => item.title === title);
  const item = match({ ...profile, isFormed: true });
  expect(item, key).toMatchObject({
    category: "permit",
    frequency: "per_event",
    ruleId: "local.seeded-city",
  });
  if (!item) {
    throw new Error("Missing scoped tent item");
  }
  expect(item.url).toContain(url);
  expect(item.nextDue).toBeUndefined();
  expect(localizeText(item.title, es)).not.toBe(item.title);
  expect(localizeText(item.description, es)).not.toBe(item.description);
  expect(match({ ...profile, activities: ["restaurant"] })).toBeUndefined();
  expect(match({ ...profile, activities: ["special-event"] })).toBeUndefined();
  expect(match({ ...profile, inUnincorporatedArea: true })).toBeUndefined();
  expect(planLaunch(profile, { startDate: asOf }).steps.some(({ item }) => item.title === title)).toBe(true);
  expect(
    buildCalendar(profile, { from: asOf, to: "2027-12-31" }).events.some((event) => event.title === title),
  ).toBe(false);
  if (city !== "Cupertino") {
    expect(read(profile).some((row) => row.title === `Check the ${city} fire prevention rules`)).toBe(false);
  }
});
