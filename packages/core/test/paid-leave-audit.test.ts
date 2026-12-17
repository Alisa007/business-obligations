import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const profile = (state: string, employeeCount = 30): BusinessProfile => ({
  state,
  city: "Sampletown",
  county: "Sample",
  employeeCount,
  entityType: "llc",
  isFormed: true,
});
const asOf = "2026-12-17";
it.each([
  ["CO", "Colorado FAMLI premiums", "2027-01-31", "0.86%"],
  ["CT", "CT Paid Leave contributions", "2026-12-31", "no penalty or interest"],
  ["DC", "DC Paid Family Leave tax", "2027-01-31", "do not withhold"],
  ["DE", "Delaware Paid Family and Medical Leave", "2027-01-30", "parental leave only"],
  ["MA", "Massachusetts Paid Family and Medical Leave", "2027-01-31", "0.42%"],
  ["ME", "Maine Paid Family and Medical Leave", "2027-01-31", "smaller employers remit 0.5%"],
  ["MN", "Minnesota Paid Leave premiums", "2027-02-01", "0.66%"],
  ["NJ", "NJ Temporary Disability", "2027-01-30", "$177,100"],
  ["NY", "NY Disability Benefits", undefined, "$451.81"],
  ["MD", "Register for Maryland Family and Medical Leave", undefined, "April 30, 2027"],
] as const)("uses the official %s paid-leave timing and guidance", (state, title, date, detail) => {
  const p = profile(state);
  const item = evaluate(p, { asOf }).items.find((x) => x.title.startsWith(title));
  expect(item?.description).toContain(detail);
  expect(item?.nextDue).toBe(date);
  expect(item?.url.length).toBeGreaterThan(0);
  expect(localizeText(item!.description, es)).not.toBe(item!.description);
  const events = buildCalendar(p, { from: asOf, to: "2027-02-01" }).events.filter(
    (e) => e.itemId === item?.id,
  );
  expect(events.map((e) => e.date)).toEqual(date ? [date] : []);
});

it("shows Maryland registration for one employee without inventing a January payment", () => {
  const match = (n: number) =>
    evaluate(profile("MD", n), { asOf }).items.find((i) =>
      i.title.includes("Maryland Family and Medical Leave"),
    );
  expect(match(0)).toBeUndefined();
  expect(match(1)?.category).toBe("registration");
  expect(match(1)?.description).toContain("first report and payment are due April 30, 2027");
});

it("keeps Delaware's small-employer threshold", () => {
  const match = (n: number) =>
    evaluate(profile("DE", n), { asOf }).items.find((i) => i.title.startsWith("Delaware Paid Family"));
  expect(match(9)).toBeUndefined();
  expect(match(10)?.description).toContain("parental leave only");
});
