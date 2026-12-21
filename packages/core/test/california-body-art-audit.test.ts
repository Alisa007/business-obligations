import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const date = "2026-12-21";
const base = {
  state: "CA",
  county: "Los Angeles",
  city: "Los Angeles",
  entityType: "llc",
  isFormed: true,
} satisfies BusinessProfile;
const cases = [
  [
    "Los Angeles",
    "Los Angeles",
    "body-art-practitioner",
    "Register the California body art practitioner separately from the facility",
    "renew annually",
    "renovar cada año",
    "leginfo.legislature.ca.gov",
  ],
  [
    "Los Angeles",
    "Los Angeles",
    "body-art-permanent-facility",
    "Check the California health permit for a permanent body art facility",
    "separate from the practitioner",
    "distinto del registro",
    "www.smchealth.org",
  ],
  [
    "Los Angeles",
    "Los Angeles",
    "body-art-visiting-practitioner",
    "Check how long a visiting California body art registration is valid",
    "five consecutive days or 15 days total",
    "cinco días consecutivos o 15 días",
    "leginfo.legislature.ca.gov",
  ],
  [
    "Los Angeles",
    "Los Angeles",
    "body-art-event-organizer",
    "Get the Los Angeles County body art event organizer permit",
    "does not cover the participating booths",
    "no cubre los puestos",
    "publichealth.lacounty.gov",
  ],
  [
    "Los Angeles",
    "Los Angeles",
    "body-art-event-booth",
    "Apply at least 30 days ahead for a Los Angeles County body art booth",
    "one practitioner may work per booth",
    "un profesional por puesto",
    "admin.publichealth.lacounty.gov",
  ],
  [
    "San Diego",
    "San Diego",
    "body-art-permanent-facility",
    "Follow San Diego County plan check before opening a body art facility",
    "50–80% completion",
    "50 y el 80 %",
    "www.sandiegocounty.gov",
  ],
  [
    "San Diego",
    "San Diego",
    "body-art-practitioner",
    "Renew San Diego County body art registration with the location agreement",
    "signed Practitioner Location of Operation Agreement",
    "acuerdo firmado",
    "www.sandiegocounty.gov",
  ],
  [
    "San Mateo",
    "Redwood City",
    "body-art-practitioner",
    "Arrange the first San Mateo County body art practitioner inspection",
    "on-site registration inspection",
    "inspección presencial",
    "smchealth.org",
  ],
  [
    "San Mateo",
    "Redwood City",
    "body-art-practitioner",
    "Renew San Mateo County body art registration 30 days before expiration",
    "at least 30 days",
    "al menos 30 días",
    "smchealth.org",
  ],
  [
    "Orange",
    "Irvine",
    "body-art-training-live-model",
    "Register Orange County body art trainees who work on live models",
    "registered in advance",
    "registro previo",
    "www.ochealthinfo.com",
  ],
] as const;
function profile(county: string, city: string, activity: string): BusinessProfile {
  return { ...base, county, city, activities: [activity] };
}

it.each(cases)("%s / %s / %s: %s", (county, city, activity, title, english, spanish, host) => {
  const p = profile(county, city, activity);
  const plan = evaluate(p, { asOf: date });
  const item = plan.items.find((i) => i.title === title);
  expect(item?.description).toContain(english);
  expect(item?.jurisdiction).toBe(
    host === "leginfo.legislature.ca.gov" || host === "www.smchealth.org" ? "state" : "county",
  );
  expect(item?.url?.some((url) => new URL(url).hostname === host)).toBe(true);
  expect(localize(plan, es).items.find((i) => i.id === item?.id)?.description).toContain(spanish);
  expect(buildCalendar(p, { from: date, to: "2027-12-31" }).events.some((e) => e.title === title)).toBe(
    false,
  );
});
it.each(["Long Beach", "Pasadena", "Vernon"])("does not direct %s to the county event process", (city) => {
  const items = evaluate(
    { ...base, city, activities: ["body-art-event-organizer", "body-art-event-booth"] },
    { asOf: date },
  ).items;
  expect(items.some((i) => i.title === cases[3][3] || i.title === cases[4][3])).toBe(false);
});
it("does not infer facility ownership or activity from a practitioner or generic personal-services NAICS", () => {
  const practitioner = evaluate(profile("San Diego", "San Diego", "body-art-practitioner"), { asOf: date });
  expect(practitioner.items.some((i) => i.title === cases[1][3] || i.title === cases[5][3])).toBe(false);
  const business = evaluate({ ...base, naics: "812199" }, { asOf: date });
  expect(business.items.some((i) => cases.some((row) => row[3] === i.title))).toBe(false);
});
it("keeps the organizer, visitor and booth rules separate", () => {
  const booth = evaluate(profile("Los Angeles", "Los Angeles", "body-art-event-booth"), { asOf: date });
  const visitor = evaluate(profile("Los Angeles", "Los Angeles", "body-art-visiting-practitioner"), {
    asOf: date,
  });
  expect(booth.items.some((i) => i.title === cases[3][3])).toBe(false);
  expect(
    visitor.items.some((i) => [cases[0][3], cases[3][3], cases[4][3]].some((title) => title === i.title)),
  ).toBe(false);
});
it("does not apply county and state checks in Oregon", () => {
  const other = evaluate(
    { ...base, state: "OR", county: "Marion", city: "Salem", activities: ["body-art-practitioner"] },
    { asOf: date },
  );
  expect(other.items.some((i) => cases.some((row) => row[3] === i.title))).toBe(false);
});
