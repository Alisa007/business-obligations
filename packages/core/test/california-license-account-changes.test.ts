import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const titles = {
  "El Cajon": "Obtain and renew the El Cajon business license",
  "Imperial Beach": "Obtain and renew an Imperial Beach business license",
  Encinitas: "Read Encinitas's home occupation regulations",
} as const;
const p = (city: string, homeBased = false): BusinessProfile => ({
  city,
  county: "San Diego",
  state: "CA",
  entityType: "llc",
  isFormed: true,
  inUnincorporatedArea: false,
  homeBased,
});
const cases = [
  ["El Cajon", "description", "separately by site and business type", "por sede y actividad", "14446"],
  ["El Cajon", "description", "Renew January 1", "Renueve el 1 de enero", "/44368027"],
  ["El Cajon", "description", "Buyers file anew", "comprador solicita licencia nueva", "14446"],
  ["El Cajon", "description", "file the location-change form", "formulario de cambio", "14446"],
  [
    "El Cajon",
    "description",
    "closures or sales in writing with the date and any buyer name",
    "cierre o venta por escrito con fecha y nombre",
    "14446",
  ],
  ["El Cajon", "fee", "nonprofits need no license", "sin fines de lucro no necesitan licencia", "14446"],
  [
    "Imperial Beach",
    "description",
    "location or use changes need a new application",
    "ubicación o uso exige nueva solicitud",
    "/179/Business-Licenses",
  ],
  [
    "Imperial Beach",
    "description",
    "all city approvals and post the license",
    "aprobaciones municipales y exhiba la licencia",
    "/179/Business-Licenses",
  ],
  ["Imperial Beach", "fee", "Pay before issuance", "Pague antes de la emisión", "/179/Business-Licenses"],
  [
    "Encinitas",
    "description",
    "Normally only residents may work there",
    "solo pueden trabajar los residentes",
    "/44484315",
  ],
] as const;
it.each(cases)("checks %s %s for %s", (city, field, en, spanish, source) => {
  const result = evaluate(p(city, city === "Encinitas"));
  const index = result.items.findIndex((i) => i.title === titles[city]);
  const item = result.items[index];
  const translation = localize(result, es).items[index];
  expect([item?.url].flat().some((url) => url?.includes(source))).toBe(true);
  expect(field === "fee" ? item?.cost.note : item?.description).toContain(en);
  expect(field === "fee" ? translation?.cost.note : translation?.description).toContain(spanish);
});
it("exports El Cajon’s due date instead of December expiry or the grace cutoff", () => {
  const calendar = buildCalendar(p("El Cajon"), { from: "2026-12-30", to: "2027-02-02" });
  const events = calendar.events.filter((e) => e.title === titles["El Cajon"]);
  expect(events.map((e) => e.date)).toEqual(["2027-01-01"]);
  expect(toICS(events)).toContain("DTSTART;VALUE=DATE:20270101");
});
it("keeps Encinitas’s home-only zoning rule out of a confirmed commercial profile", () => {
  expect(evaluate(p("Encinitas")).items.some((i) => i.title === titles.Encinitas)).toBe(false);
});
