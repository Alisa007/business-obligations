import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2027-01-05";
const base = {
  state: "CA",
  city: "Fresno",
  county: "Fresno",
  entityType: "llc",
  isFormed: true,
} satisfies BusinessProfile;

it.each([
  [
    "ca-industrial-stormwater-noi-coverage",
    "industrial stormwater annual report",
    "July 15",
    "informe anual",
  ],
  [
    "ca-industrial-stormwater-nona-no-discharge",
    "no-discharge claim",
    "professional engineer",
    "ausencia de descarga",
  ],
  ["ca-industrial-stormwater-era-level-1", "stormwater Level 1 actions", "October 1", "Nivel 1"],
  ["ca-industrial-stormwater-era-level-2", "stormwater Level 2 filings", "after the action plan", "Nivel 2"],
  [
    "ca-industrial-stormwater-sampling-results",
    "industrial stormwater sampling results",
    "obtaining the laboratory results",
    "muestreo",
  ],
  [
    "ca-construction-stormwater-noi-coverage",
    "construction stormwater annual report",
    "at least 90 days",
    "construcción",
  ],
  [
    "ca-construction-stormwater-termination",
    "termination of California construction stormwater",
    "Keep complying until approved",
    "fin de la cobertura",
  ],
  [
    "ca-underground-storage-tank-operation",
    "underground storage tank operating permit",
    "separate from approval to install",
    "permiso de operación",
  ],
  [
    "ca-underground-storage-tank-designated-operator",
    "designated tank operator inspections",
    "at least every 30 days",
    "operador designado",
  ],
  [
    "ca-underground-storage-tank-legacy-closure",
    "closure for California single-walled tanks",
    "December 31, 2025",
    "cierre permanente",
  ],
] as const)(
  "keeps %s scoped to the actual project, tank or permit condition",
  (activity, title, note, translated) => {
    const p: BusinessProfile = { ...base, activities: [activity] };
    const r = evaluate(p, { asOf });
    const i = r.items.find((x) => x.title.includes(title));
    expect(i?.description).toContain(note);
    expect(i?.url?.length).toBeGreaterThan(0);
    expect(localize(r, es).items.find((x) => x.id === i?.id)?.title).toContain(translated);
    for (const q of [
      { ...p, activities: [] },
      { ...p, state: "OR", city: "Portland", county: "Multnomah" },
    ]) {
      expect(evaluate(q, { asOf }).items.some((x) => x.id === i?.id)).toBe(false);
    }
    expect(buildCalendar(p, { from: asOf, to: "2027-12-31" }).events.some((x) => x.itemId === i?.id)).toBe(
      false,
    );
  },
);

it("does not apply the industrial annual report to no-exposure status alone", () => {
  const r = evaluate({ ...base, activities: ["industrial-stormwater-no-exposure"] }, { asOf });
  expect(r.items.some((x) => x.title.includes("industrial stormwater annual report"))).toBe(false);
  expect(r.items.some((x) => x.title.includes("industrial stormwater no-exposure status"))).toBe(true);
});
