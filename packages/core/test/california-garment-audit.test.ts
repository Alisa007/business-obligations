import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-21";
const base: BusinessProfile = {
  state: "CA",
  city: "Los Angeles",
  county: "Los Angeles",
  entityType: "llc",
  isFormed: true,
};
const cases = [
  [
    "garment-contractor",
    "Check California garment manufacturer or contractor registration",
    "Ordinary apparel retail",
    "venta minorista",
  ],
  [
    "garment-contractor",
    "Check the California garment registration exam",
    "qualified person",
    "persona calificada",
  ],
  ["garment-contractor", "Renew a California garment registration before it expires", "one year", "un año"],
  [
    "garment-contractor",
    "Check whether a wage violation triggers a garment registration bond",
    "$5,000",
    "$5,000",
  ],
  [
    "garment-contractor",
    "Notify California before moving a registered garment operation",
    "two weeks",
    "dos semanas",
  ],
  [
    "garment-contractor",
    "Put California garment manufacturing contracts in writing",
    "payment terms",
    "condiciones de pago",
  ],
  ["garment-brand-guarantor", "Keep California garment records for four years", "four years", "cuatro años"],
  [
    "garment-contractor",
    "Name manufacturers on California garment contractor pay statements",
    "during the pay period",
    "período de pago",
  ],
  ["garment-contractor", "Check California’s garment piece-rate prohibition", "hourly rate", "por hora"],
  [
    "garment-brand-guarantor",
    "Check California brand-guarantor responsibility for unpaid wages",
    "jointly liable",
    "conjuntamente",
  ],
] as const;

it.each(cases)("%s: %s", (activity, title, english, spanish) => {
  const profile = { ...base, activities: [activity] };
  const plan = evaluate(profile, { asOf });
  const item = plan.items.find((x) => x.title === title);
  expect(item?.jurisdiction).toBe("state");
  expect(item?.description).toContain(english);
  expect(item?.url?.[0]).toMatch(/^https:\/\//);
  expect(localize(plan, es).items.find((x) => x.id === item?.id)?.description).toContain(spanish);
  expect(evaluate({ ...base, naics: "339114" }, { asOf }).items.some((x) => x.title === title)).toBe(false);
  expect(buildCalendar(profile, { from: asOf, to: "2027-12-31" }).events.some((x) => x.title === title)).toBe(
    false,
  );
});
it("keeps a conditional registration check for apparel manufacturers", () => {
  expect(evaluate({ ...base, naics: "315210" }, { asOf }).items.some((x) => x.title === cases[0][1])).toBe(
    true,
  );
});
it("does not treat a brand-only buyer as a garment contractor", () => {
  const plan = evaluate({ ...base, activities: ["garment-brand-guarantor"] }, { asOf });
  expect(plan.items.some((x) => x.title === cases[7][1])).toBe(false);
  expect(plan.items.some((x) => x.title === cases[9][1])).toBe(true);
});
