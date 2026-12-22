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
    "dre-salesperson",
    "Get a California real estate salesperson license",
    "responsible broker",
    "corredor responsable",
  ],
  ["dre-broker", "Get a California real estate broker license", "$600", "$600"],
  [
    "dre-corporate-brokerage",
    "License the California real estate brokerage corporation",
    "designated licensed broker-officer",
    "directivo designado",
  ],
  [
    "dre-corporate-brokerage",
    "File a California brokerage supervision delegation",
    "within five days",
    "en cinco días",
  ],
  ["dre-salesperson", "Submit fingerprints for an original California real estate license", "$49", "$49"],
  ["dre-salesperson", "Renew a California real estate license before expiration", "$675", "$675"],
  [
    "dre-salesperson",
    "Check California real estate continuing education for renewal",
    "45 hours",
    "45 horas",
  ],
  ["prepaid-rental-listing-service", "Check California prepaid rental listing licensing", "$175", "$175"],
  [
    "prepaid-rental-listing-service",
    "Register an additional California prepaid rental listing location",
    "RE 274",
    "RE 274",
  ],
  ["dre-mortgage-origination", "Check the California DRE mortgage originator endorsement", "NMLS", "NMLS"],
] as const;
it.each(cases)("%s: %s", (activity, title, english, spanish) => {
  const profile = { ...base, activities: [activity] };
  const plan = evaluate(profile, { asOf });
  const item = plan.items.find((x) => x.title === title);
  expect(item?.jurisdiction).toBe("state");
  expect(item?.description).toContain(english);
  expect(item?.url?.[0]).toMatch(/^https:\/\//);
  expect(localize(plan, es).items.find((x) => x.id === item?.id)?.description).toContain(spanish);
  expect(evaluate({ ...base, naics: "531210" }, { asOf }).items.some((x) => x.title === title)).toBe(false);
  expect(buildCalendar(profile, { from: asOf, to: "2027-12-31" }).events.some((x) => x.title === title)).toBe(
    false,
  );
});
it("does not infer brokerage, prepaid listing or mortgage origination from a salesperson selection", () => {
  const plan = evaluate({ ...base, activities: ["dre-salesperson"] }, { asOf });
  expect(plan.items.some((x) => x.title === cases[0][1])).toBe(true);
  for (const i of [1, 2, 3, 7, 8, 9]) {
    expect(plan.items.some((x) => x.title === cases[i]![1])).toBe(false);
  }
});
