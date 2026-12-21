import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

function profile(county: string, city: string): BusinessProfile {
  return { state: "CA", county, city, entityType: "llc", isFormed: true, formationDate: "2025-01-01" };
}

const statement = (county: string, city: string) => {
  const p = profile(county, city);
  const result = evaluate(p, { asOf: "2027-01-05" });
  const item = result.items.find(
    (entry) =>
      entry.obligationType === "property_tax_return" &&
      entry.title.includes("business personal property return"),
  );
  const spanish = localize(result, es).items.find((entry) => entry.id === item?.id);
  return { profile: p, item, spanish };
};

it.each([
  ["5 p.m. April 1", "5 p. m. del 1 de abril"],
  ["5 p.m. on May 7", "5 p. m. del 7 de mayo"],
  ["next-business-day postmark", "matasellos del siguiente día hábil"],
  ["countywide cost", "costo total"],
  ["separate statement for each location", "una declaración por cada ubicación"],
  ["January 1 at 12:01 a.m.", "1 de enero a las 12:01 a. m."],
  ["even if the business has closed", "aunque el negocio haya cerrado"],
  ["Part III", "Parte III"],
  ["not depreciated book value", "no el valor contable depreciado"],
  [
    "not operating supplies or equipment already rented out",
    "no los suministros de operación ni el equipo ya arrendado",
  ],
  ["correct non-willful mistakes by May 31", "corrija errores no intencionales hasta el 31 de mayo"],
  ["BOE-100-B with the state within 90 days", "al estado el formulario BOE-100-B en un plazo de 90 días"],
])("provides source-based statewide directions: %s", (english, translation) => {
  const { item, spanish } = statement("Alameda", "Oakland");
  expect(item?.description).toContain(english);
  expect(spanish?.description).toContain(translation);
});

it("preserves the assessor case and the exact aggregate threshold", () => {
  const { item } = statement("Alameda", "Oakland");
  expect(item?.description).toContain("if the assessor requests it");
  expect(item?.description).toContain("at least $100,000");
  expect(item?.penalty?.note).toContain("assessed value");
  expect(
    [item?.url].flat().some((url) => url && new URL(url).searchParams.get("sectionNum") === "441."),
  ).toBe(true);
});

it("keeps a separate source for Orange's low-value exemption without suppressing an assessor request", () => {
  const { item, spanish } = statement("Orange", "Orange");
  expect(item?.description).toContain("assessed value of $10,000 or less");
  expect(item?.description).toContain("does not cancel a filing requested by the assessor");
  expect(spanish?.description).toContain("valor tasado de $10,000 o menos");
  expect([item?.url].flat().some((url) => url && new URL(url).hostname === "ocassessor.gov")).toBe(true);
  expect(statement("Sacramento", "Sacramento").item?.description).not.toContain("assessed value of $10,000");
});

it("does not direct Sacramento farms to the ordinary form", () => {
  const { item, spanish } = statement("Sacramento", "Sacramento");
  expect(item?.description).toContain("agricultural statement (BOE-571-A)");
  expect(spanish?.description).toContain("declaración agrícola del condado (BOE-571-A)");
  expect([item?.url].flat().some((url) => url && new URL(url).hostname === "assessor.saccounty.gov")).toBe(
    true,
  );
  expect(statement("Alameda", "Oakland").item?.description).not.toContain("BOE-571-A");
});

it.each([
  ["Orange", "Orange"],
  ["Alameda", "Oakland"],
  ["San Diego", "San Diego"],
  ["Sacramento", "Sacramento"],
  ["Santa Clara", "San Jose"],
])(
  "leaves the statement as an applicability check without creating a calendar event in %s",
  (county, city) => {
    const { item, profile: p } = statement(county, city);
    expect(item?.kind).toBe("prompt");
    expect(item?.nextDue).toBeUndefined();
    expect(item?.description).toContain("at least $100,000");
    const events = buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events;
    expect(events.some((event) => event.title === item?.title)).toBe(false);
    expect(toICS(events)).not.toContain("BOE-100-B");
  },
);
