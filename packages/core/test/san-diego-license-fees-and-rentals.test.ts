import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const base: BusinessProfile = {
  state: "CA",
  county: "San Diego",
  city: "El Cajon",
  entityType: "llc",
  isFormed: true,
  inUnincorporatedArea: false,
};
const date = "2026-12-18";
const elCajon = "Obtain and renew the El Cajon business license";
const imperialBeach = "Obtain and renew an Imperial Beach business license";
const cabaret = "Check El Cajon’s special operation license for cabarets and dance halls";

const facts = [
  [elCajon, "fee", "$4 state fee", "$4 de tarifa estatal", "/14450/"],
  [elCajon, "fee", "$20 per dwelling unit", "$20 por vivienda", "/14450/"],
  [elCajon, "fee", "does not refund fees or taxes", "no devuelve tarifas ni impuestos", "/14446/"],
  [cabaret, "description", "get the business license first", "primero la licencia comercial", "/44368183"],
  [
    cabaret,
    "fee",
    "$335 for the special operation application and investigation",
    "$335 por la solicitud e investigación",
    "/29523/",
  ],
  [
    imperialBeach,
    "description",
    "prior-year employee average",
    "promedio de empleados del año anterior",
    "/42860960",
  ],
  [imperialBeach, "description", "stays under 30 days", "estancias de menos de 30 días", "cat=21"],
  [imperialBeach, "fee", "$50 processing for standard new licenses, $30 to renew", "$50 de trámite", "/280/"],
  [imperialBeach, "fee", "$30 for a duplicate", "$30 por un duplicado", "/280/"],
  [imperialBeach, "fee", "annual fire inspection", "inspección anual de incendios", "cat=21"],
] as const;

it.each(facts)("shows the verified requirement for %s", (title, field, en, spanish, source) => {
  const profile: BusinessProfile = {
    ...base,
    city: title === imperialBeach ? "Imperial Beach" : "El Cajon",
    activities: title === cabaret ? ["event-venue"] : [],
  };
  const result = evaluate(profile, { asOf: date });
  const item = result.items.find((entry) => entry.title === title);
  const translated = localize(result, es).items.find((entry) => entry.id === item?.id);
  expect(field === "fee" ? item?.cost.note : item?.description).toContain(en);
  expect(field === "fee" ? translated?.cost.note : translated?.description).toContain(spanish);
  expect([item?.url].flat().some((url) => url?.includes(source))).toBe(true);
});

it("keeps the special operation license scoped and preserves the El Cajon renewal calendar", () => {
  expect(evaluate(base, { asOf: date }).items.some((entry) => entry.title === cabaret)).toBe(false);
  const calendar = buildCalendar(base, { from: "2026-12-30", to: "2027-02-02" });
  const events = calendar.events.filter((entry) => entry.title === elCajon);
  expect(events.map((entry) => entry.date)).toEqual(["2027-01-01"]);
  expect(toICS(events)).toContain("DTSTART;VALUE=DATE:20270101");
});
