import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, nextDueDate, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const titles = {
  "La Mesa": "Obtain a La Mesa business license or tax certificate",
  Santee: "Renew a Santee business license by its listed expiration",
  "Lemon Grove": "Obtain and renew a Lemon Grove business license",
  Encinitas: "Obtain a Encinitas business license or tax certificate",
  "Imperial Beach": "Obtain and renew an Imperial Beach business license",
} as const;
const p = (city: string): BusinessProfile => ({
  city,
  county: "San Diego",
  state: "CA",
  entityType: "llc",
  isFormed: true,
  inUnincorporatedArea: false,
});
const cases = [
  [
    "La Mesa",
    "fee",
    "$39 plus $3 per employee over 20 hours/week",
    "$3 por empleado de más de 20 horas",
    "/440/In-City",
  ],
  ["La Mesa", "fee", "outside businesses: $74", "negocios de fuera: $74", "/442/Out-of-City"],
  [
    "La Mesa",
    "fee",
    "Home occupation: $39, or $74 for contractors",
    "Actividad en casa: $39, o $74 para contratistas",
    "/441/In-City-Home-Occupation",
  ],
  ["Santee", "fee", "reprint costs $6", "reimpresión cuesta $6", "consolidated-fee-schedule"],
  ["Santee", "fee", "3% card or 0.7% e-check", "3% con tarjeta o 0,7%", "consolidated-fee-schedule"],
  [
    "Lemon Grove",
    "description",
    "rentals with three or more units",
    "alquileres de tres o más unidades",
    "/business-development/business-licenses",
  ],
  [
    "Lemon Grove",
    "description",
    "payment with the application for Planning review",
    "Adjunte el pago para revisión urbanística",
    "/business-development/business-licenses",
  ],
  [
    "Encinitas",
    "description",
    "even for temporary or outside businesses",
    "negocios temporales o de fuera",
    "/business/business-registration",
  ],
  [
    "Encinitas",
    "fee",
    "Nonprofits also pay the city processing and renewal fees",
    "también pagan los cargos municipales",
    "/business/business-registration",
  ],
  [
    "Imperial Beach",
    "description",
    "30th day after expiry to avoid late charges",
    "día 30 posterior para evitar recargos",
    "/179/Business-Licenses",
  ],
] as const;
it.each(cases)("checks %s %s wording for %s", (city, field, en, spanish, source) => {
  const result = evaluate(p(city));
  const index = result.items.findIndex((i) => i.title === titles[city]);
  const item = result.items[index];
  const translation = localize(result, es).items[index];
  expect([item?.url].flat().some((url) => url?.includes(source))).toBe(true);
  expect(field === "fee" ? item?.cost.note : item?.description).toContain(en);
  expect(field === "fee" ? translation?.cost.note : translation?.description).toContain(spanish);
});

it("keeps Imperial Beach renewal tied to issuance without inventing a calendar date", () => {
  const profile = p("Imperial Beach");
  const plan = evaluate(profile, { asOf: "2027-08-01" });
  const item = plan.items.find((x) => x.title === titles["Imperial Beach"]);
  expect(item?.due).toBeDefined();
  expect(
    nextDueDate(item!.due!, { asOf: "2027-08-01", biennial: false, licenseIssuedOn: "2026-08-18" }),
  ).toBe("2027-08-18");
  const calendar = buildCalendar(profile, { from: "2027-08-01", to: "2027-09-30" });
  expect(calendar.events.some((e) => e.title === titles["Imperial Beach"])).toBe(false);
});
