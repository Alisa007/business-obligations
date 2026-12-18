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
  ["alcohol-venue-advertising", "qualifying venue alcohol", "25503.6", "publicidad"],
  ["farm-labor-contractor-licensing", "farm labor contractor surety", "$150,000", "fianza"],
  ["initial-cpa-licensure", "legacy CPA licensure", "December 31, 2028", "anterior"],
  [
    "agricultural-schoolsite-pesticide-compliance",
    "agricultural schoolsite notification",
    "April 30, 2027",
    "aviso",
  ],
  [
    "agricultural-pesticide-medical-supervision",
    "pesticide worker medical supervision",
    "January 1, 2030",
    "supervisión",
  ],
  ["outdoor-groundwater-list-compliance", "groundwater-list operator ID", "6800(b) or (c)", "operador"],
  ["structural-pest-control-initial-exam", "structural pest control exams", "October 1, 2026", "exámenes"],
  [
    "structural-pest-control-individual-renewal",
    "individual California structural pest control license",
    "June 30",
    "individual",
  ],
  ["structural-pest-control-wdo-activity", "wood-destroying organism activity", "10 business days", "madera"],
  ["structural-pest-control-company", "structural pest control company", "$12,500", "empresa"],
] as const)("scopes %s to the reported activity", (activity, title, detail, esTitle) => {
  const p: BusinessProfile = { ...base, activities: [activity] };
  const r = evaluate(p, { asOf });
  const i = r.items.find((x) => x.title.includes(title));
  expect(i?.description).toContain(detail);
  expect(i?.url?.length).toBeGreaterThan(0);
  expect(localize(r, es).items.find((x) => x.id === i?.id)?.title).toContain(esTitle);
  for (const q of [
    { ...p, activities: [] },
    { ...p, state: "OR", city: "Portland", county: "Multnomah" },
  ]) {
    expect(evaluate(q, { asOf }).items.some((x) => x.id === i?.id)).toBe(false);
  }
  expect(buildCalendar(p, { from: asOf, to: "2027-12-31" }).events.some((x) => x.itemId === i?.id)).toBe(
    false,
  );
});
