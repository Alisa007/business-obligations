import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const wa: BusinessProfile = {
  state: "WA",
  county: "King",
  city: "Seattle",
  entityType: "llc",
  isFormed: true,
};
const asOf = "2026-12-17";
const cases = [
  [{ naics: "456110" }, "critical-access-pharmacy", "0.138%"],
  [{ activities: ["prescription-drug-warehousing-resale"] }, "prescription-drug-warehousing", "0.5%"],
  [{ activities: ["peer-to-peer-car-sharing-platform"] }, "peer-car-sharing-tax", "9.9%"],
  [{ activities: ["battery-stewardship-producer"] }, "portable-battery-stewardship", "July 1, 2029"],
] as const satisfies readonly (readonly [Partial<BusinessProfile>, string, string])[];

it.each(cases)("scopes Washington rule %j / %s to the right activity", (selection, id, detail) => {
  const p = { ...wa, ...selection };
  const found = evaluate(p, { asOf }).items.find((i) => i.id.endsWith(`wa.${id}`));
  if (!found) {
    throw new Error(`No Washington rule for ${id}`);
  }
  expect(found.description).toContain(detail);
  expect(found.url?.some((u) => u.startsWith("https://"))).toBe(true);
  expect(localizeText(found.description, es)).not.toBe(found.description);
  expect(evaluate({ ...wa, naics: "493110" }, { asOf }).items.some((i) => i.id === found.id)).toBe(false);
  expect(buildCalendar(p, { from: asOf, to: "2027-12-31" }).events.some((e) => e.itemId === found.id)).toBe(
    false,
  );
});

it("keeps Washington breach reporting conditional on harm, without calendar dates", () => {
  const found = evaluate(wa, { asOf }).items.find((i) => i.id.endsWith("wa.data-breach-notification"));
  if (!found) {
    throw new Error("No Washington data breach rule");
  }
  expect(found.description).toContain("reasonably likely to harm");
  expect(found.description).toContain("more than 500");
  expect(found.description).toContain("alert its owner or licensee immediately");
  expect(found.nextDue).toBeUndefined();
  expect(localizeText(found.description, es)).not.toBe(found.description);
});

it("distinguishes California's Jan 2027 cap from Washington producer registration", () => {
  const ca: BusinessProfile = {
    ...wa,
    state: "CA",
    county: "Alameda",
    city: "Oakland",
    activities: ["covered-battery-embedded-retail"],
  };
  const rows = evaluate(ca, { asOf }).items;
  const found = rows.find((i) => i.id.endsWith("ca.battery-embedded-fee"));
  if (!found) {
    throw new Error("No California battery-embedded fee");
  }
  expect(found.description).toContain("cap drops from $15 to $1");
  expect(found.url).toContain("https://cdtfa.ca.gov/formspubs/L1047.pdf");
  expect(localizeText(found.description, es)).not.toBe(found.description);
  expect(rows.some((i) => i.id.endsWith("wa.portable-battery-stewardship"))).toBe(false);
});
