import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const ca: BusinessProfile = {
  state: "CA",
  county: "Alameda",
  city: "Oakland",
  entityType: "llc",
  isFormed: true,
};
const asOf = "2026-12-17";
const cases = [
  [{ activities: ["packaging-producer"] }, "packaging-producer-responsibility", "whichever is earlier"],
  [{ activities: ["prepaid-mobile-telephony-retail"] }, "prepaid-mobile-telephony-retail", "$0.11 for 988"],
  [{ activities: ["alcohol-wholesale-supply"] }, "alcohol-tied-house-credit", "day 32 after delivery"],
  [{ activities: ["pharmacy-benefit-manager"] }, "pharmacy-benefit-manager-license", "DMHC 10-293"],
  [{ activities: ["tobacco-retail"] }, "tobacco-nitrous-site", "sites where they store or sell"],
  [{ activities: ["vape-retail"] }, "disposable-battery-vapor-device", "January 1, 2028"],
  [{ activities: ["tobacco-retail"] }, "tobacco-screening-sign", "July 1, 2027"],
  [{ naics: "238220" }, "contractor-final-tax-liabilities", "written installment agreement"],
  [{ activities: ["untaxed-digital-product-purchase"] }, "untaxed-digital-purchases", "within 90 days"],
  [{ activities: ["lithium-extraction"] }, "lithium-extraction-excise", "$660 over 20,000"],
] as const satisfies readonly (readonly [Partial<BusinessProfile>, string, string])[];

it.each(cases)("evaluates the sourced California duty %j / %s", (override, id, clause) => {
  const p = { ...ca, ...override };
  const item = evaluate(p, { asOf }).items.find((i) => i.id.endsWith(`ca.${id}`));
  if (!item) {
    throw new Error(`No matching California rule: ${id}`);
  }
  expect(item.description).toContain(clause);
  expect(item.url?.some((u) => u.startsWith("https://"))).toBe(true);
  expect(localizeText(item.description, es)).not.toBe(item.description);
  expect(evaluate({ ...ca, naics: "541511" }, { asOf }).items.some((i) => i.id === item.id)).toBe(false);
  expect(buildCalendar(p, { from: asOf, to: "2028-12-31" }).events.some((e) => e.itemId === item.id)).toBe(
    false,
  );
});

it("keeps lender and pharmacy retail profiles out of the PBM licensing rule", () => {
  const p: BusinessProfile = { ...ca, activities: ["retail-pharmacy"], naics: "456110" };
  expect(evaluate(p, { asOf }).items.some((i) => i.id.endsWith("ca.pharmacy-benefit-manager-license"))).toBe(
    false,
  );
});
