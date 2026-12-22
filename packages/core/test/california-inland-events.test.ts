import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-20";
const cases = [
  [
    "Hesperia",
    "60 days",
    "60 antes",
    "https://www.hesperiaca.gov/DocumentCenter/View/886/Temporary-Special-Event-Signage-Application#page=1",
  ],
  [
    "Victorville",
    "15 days",
    "15 días",
    "https://library.municode.com/ca/victorville/codes/code_of_ordinances?nodeId=TIT16DECO_CH3ZOLAUSRE_ART4TEUSPE",
  ],
  [
    "Adelanto",
    "5,000",
    "5,000",
    "https://codelibrary.amlegal.com/codes/adelanto/latest/adelanto_ca/0-0-0-11246",
  ],
  ["Yucaipa", "90 to 365 days", "90 y 365 días", "https://ecode360.com/51408237"],
  [
    "Colton",
    "30 working days",
    "30 días hábiles",
    "https://www.coltonca.gov/593/Special-Events-Application-Process",
  ],
  [
    "Rialto",
    "30 days",
    "30 días",
    "https://www.rialtoca.gov/DocumentCenter/View/2943/Temporary-Use-Permit-Application#page=2",
  ],
  [
    "Redlands",
    "more than 50 attendees",
    "más de 50 asistentes",
    "https://www.redlands.gov/special-events-2/",
  ],
  [
    "Fontana",
    "Apply at least 90 days ahead",
    "solicite con al menos 90 días",
    "https://www.fontanaca.gov/DocumentCenter/View/47342/Special-Event-ApplicationNEW10-2025?bidId=#page=1",
  ],
  [
    "San Bernardino",
    "up to 100 people",
    "hasta 100 personas",
    "https://www.sanbernardino.gov/DocumentCenter/View/2721/1970-Temporary-Use-Permits-PDF",
  ],
  [
    "Rancho Cucamonga",
    "at least two weeks",
    "al menos dos semanas",
    "https://www.cityofrc.us/sites/default/files/2023-01/Temporary%20Use%20Permit.pdf#page=1",
  ],
] as const;

it.each(cases)("finds the organizer route in %s", (city, english, spanish, url) => {
  const title =
    city === "Rancho Cucamonga"
      ? "Check Rancho Cucamonga’s temporary-use permit for commercial events"
      : `Check ${city} special event approval`;
  const input: BusinessProfile = {
    state: "CA",
    county: "San Bernardino",
    city,
    entityType: "llc",
    isFormed: true,
    inUnincorporatedArea: false,
    activities: ["event-organizer"],
  };
  const plan = evaluate(input, { asOf });
  const item = plan.items.find((i) => i.title === title);
  expect(item).toMatchObject({
    jurisdiction: "city",
    kind: "prompt",
    description: expect.stringContaining(english),
    url: expect.arrayContaining([url]),
  });
  const translated = localize(plan, es).items.find((i) => i.id === item?.id);
  expect(translated?.description).toContain(spanish);
  const vendor: BusinessProfile = { ...input, activities: ["sidewalk-vending"] };
  for (const other of [vendor, { ...input, activities: [] }, { ...input, inUnincorporatedArea: true }]) {
    expect(evaluate(other, { asOf }).items.some((i) => i.title === title)).toBe(false);
  }
  expect(buildCalendar(input, { from: asOf, to: "2027-12-31" }).events.some((i) => i.title === title)).toBe(
    false,
  );
});
