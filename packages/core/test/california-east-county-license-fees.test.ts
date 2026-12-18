import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const titles = {
  Santee: [
    "Obtain a Santee business license or tax certificate",
    "Renew a Santee business license by its listed expiration",
  ],
  "La Mesa": [
    "Obtain a La Mesa business license or tax certificate",
    "Renew a La Mesa business license at the end of its term",
  ],
  "Lemon Grove": [
    "Obtain and renew a Lemon Grove business license",
    "Obtain and renew a Lemon Grove business license",
  ],
} as const;
const p = (city: string, homeBased = false): BusinessProfile => ({
  city,
  county: "San Diego",
  state: "CA",
  entityType: "llc",
  isFormed: true,
  homeBased,
  inUnincorporatedArea: false,
});
const cases = [
  ["Santee", 0, "fee", "$114", "$114", "consolidated-fee-schedule"],
  ["Santee", 0, "fee", "$61 for home occupation", "$61 por actividad en casa", "consolidated-fee-schedule"],
  ["Santee", 1, "fee", "$45", "$45", "consolidated-fee-schedule"],
  [
    "Santee",
    1,
    "description",
    "in-city moves need reapproval ($51",
    "requiere nueva aprobación ($51",
    "consolidated-fee-schedule",
  ],
  [
    "Santee",
    1,
    "penalty",
    "$17.50 per late month; outside businesses are exempt",
    "$17,50 por mes de atraso",
    "business-license-faqs",
  ],
  [
    "La Mesa",
    1,
    "description",
    "in-city commercial moves need Fire and Development approval",
    "aprobación de Bomberos y Desarrollo",
    "Maintaining-Your-Business-License",
  ],
  [
    "La Mesa",
    1,
    "description",
    "in writing at no charge",
    "por escrito sin cargo",
    "Maintaining-Your-Business-License",
  ],
  [
    "La Mesa",
    1,
    "fee",
    "replacement copy costs $5",
    "copia de reemplazo cuesta $5",
    "Maintaining-Your-Business-License",
  ],
  [
    "Lemon Grove",
    0,
    "description",
    "due January 1; renew by January 31",
    "vence el 1 de enero; renueve hasta el 31 de enero",
    "44605718",
  ],
  [
    "Lemon Grove",
    0,
    "fee",
    "$38 stormwater and $2 per employee",
    "$38 por aguas pluviales y $2 por empleado",
    "/business-development/business-licenses",
  ],
] as const;
it.each(cases)("checks %s license %s %s %s", (city, kind, field, en, span, source) => {
  const result = evaluate(p(city, en.includes("home occupation")));
  const index = result.items.findIndex((x) => x.title === titles[city][kind]);
  const item = result.items[index];
  const localized = localize(result, es).items[index];
  const value = (x: typeof item) =>
    field === "fee" ? x?.cost.note : field === "penalty" ? x?.penalty?.note : x?.description;
  expect([item?.url].flat().some((url) => url?.includes(source))).toBe(true);
  expect(value(item)).toContain(en);
  expect(
    field === "fee"
      ? localized?.cost.note
      : field === "penalty"
        ? localized?.penalty?.note
        : localized?.description,
  ).toContain(span);
});

it("exports the January 1 due date, not the December expiry or January grace cutoff", () => {
  const calendar = buildCalendar(p("Lemon Grove"), { from: "2026-12-30", to: "2027-02-01" });
  expect(calendar.events.filter((x) => x.title === titles["Lemon Grove"][0]).map((x) => x.date)).toEqual([
    "2027-01-01",
  ]);
  expect(toICS(calendar.events)).toContain("DTSTART;VALUE=DATE:20270101");
});
