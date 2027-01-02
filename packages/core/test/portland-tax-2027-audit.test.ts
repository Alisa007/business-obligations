import { buildCalendar, evaluate, localize, planLaunch, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import enL from "../src/locales/en/messages/local.json";
import esL from "../src/locales/es/messages/local.json";
import enO from "../src/locales/en/messages/oregon-business-pathways.json";
import esO from "../src/locales/es/messages/oregon-business-pathways.json";
import { expect, it } from "vitest";
const base: BusinessProfile = {
  state: "OR",
  city: "Portland",
  county: "Multnomah",
  entityType: "llc",
  employeeCount: 1,
  isFormed: true,
};
const asOf = "2027-01-02",
  metro = "or-metro-business-taxpayer",
  shs = "or-metro-shs-withholding-employer",
  pfa = "or-multnomah-pfa-withholding-employer",
  shsw2 = "or-metro-shs-w2-employer",
  pfaw2 = "or-multnomah-pfa-w2-employer",
  tuf = "portland-nonresidential-utility-account-holder";
const names = [
  "File Portland and Multnomah County business income taxes where applicable",
  "File Multnomah County business income tax return",
  "Register for Portland or Multnomah business tax",
  "Check Metro SHS business income tax",
  "Check local quarterly business income tax estimates",
  "Withhold the Metro Supportive Housing Services income tax for high earners",
  "Withhold the Multnomah County Preschool for All tax from high earners",
  "Submit applicable Metro SHS and Multnomah PFA W-2 information",
  "File applicable Metro SHS and Multnomah PFA withholding returns",
  "Pay Portland nonresidential transportation utility fee",
];
const relevant = (i: { title: string }) => names.includes(i.title);
const all = (p: BusinessProfile) => evaluate(p, { asOf }).items.filter(relevant);
const get = (p: BusinessProfile, index: number) => all(p).find((i) => i.title === names[index]);
const en = { ...enL, ...enO } as Record<string, string>,
  tr = { ...esL, ...esO } as Record<string, { text: string; of: string }>;
it("preserves the correct city exemption, distinguishes county and annual supporting return", () => {
  const i = get(base, 0);
  expect(i?.description).toContain("strictly below $75,000");
  expect(i?.description).toContain("below $100,000 from 2027");
  expect(i?.description).toContain("supporting tax pages");
  expect(i?.description).toContain("only if doing business in that county");
  expect(i?.url?.length).toBeGreaterThanOrEqual(3);
  expect(i?.nextDue).toBe("2027-04-15");
  expect(get(base, 1)).toBeUndefined();
});
it("covers county-only filers without assigning Portland city tax", () => {
  const p = { ...base, city: "Gresham" };
  const i = get(p, 1);
  expect(i?.description).toContain("strictly below $100,000");
  expect(i?.description).toContain("not the annual filing");
  expect(i?.nextDue).toBe("2027-04-15");
  expect(get(p, 0)).toBeUndefined();
  const uninc = { ...base, inUnincorporatedArea: true };
  expect(get(uninc, 0)).toBeUndefined();
  expect(get(uninc, 1)).toBeDefined();
});
it("does not guess April 15 for nonstandard fiscal year or nonprofit", () => {
  for (const p of [
    { ...base, fiscalYearEndMonth: 6 },
    { ...base, entityType: "nonprofit" as const },
  ]) {
    expect(get(p, 0)?.kind).toBe("prompt");
    expect(get(p, 0)?.nextDue).toBeUndefined();
    expect(get({ ...p, city: "Gresham" }, 1)?.nextDue).toBeUndefined();
  }
});
it.each(["Multnomah", "Washington County", "Clackamas"])(
  "actual Portland inside %s gets city registration; county-only income card not leaked",
  (county) => {
    const p = { ...base, county };
    expect(get(p, 0)).toBeDefined();
    expect(get(p, 2)?.description).toContain("within 60 days");
    expect(get(p, 1)).toBeUndefined();
  },
);
it("preserves separate county/Metro/City estimated thresholds and no fabricated calendar", () => {
  const i = get(base, 4);
  expect(i?.description).toContain("both current and prior-year");
  expect(i?.description).toContain("at least $1,000");
  expect(i?.description).toContain("$5,000 for Metro SHS");
  expect(i?.description).toContain("December 15");
  expect(i?.description).toContain("100% of prior or 90% of current");
  expect(i?.nextDue).toBeUndefined();
});
it("requires actual Metro boundary and global receipts strictly above five million", () => {
  expect(get({ ...base, annualRevenue: 5000000 }, 3)).toBeUndefined();
  const i = get({ ...base, annualRevenue: 5000001 }, 3);
  expect(i?.description).toContain("actually doing business within the Metro boundary");
  expect(i?.description).toContain("$5 million or less are exempt and no Metro business return");
  expect(i?.kind).toBe("prompt");
  expect(i?.nextDue).toBeUndefined();
  expect(get({ ...base, annualRevenue: 5000001, entityType: "sole_proprietorship" }, 3)).toBeUndefined();
  expect(get({ ...base, activities: [metro] }, 3)).toBeDefined();
});
it.each(["Multnomah", "Washington", "Clackamas"])(
  "SHS generic employer prompt has no presumed quarterly payment in %s",
  (county) => {
    const p = { ...base, county };
    const i = get(p, 5);
    expect(i?.description).toContain("work within Metro");
    expect(i?.description).toContain("$200,000 or more");
    expect(i?.description).toContain("applicable Oregon deductions");
    expect(i?.kind).toBe("prompt");
    expect(i?.nextDue).toBeUndefined();
    expect(get(p, 8)).toBeUndefined();
  },
);
it("retains correct delayed PFA hike, adds rates and work/location scope", () => {
  const i = get(base, 6);
  expect(i?.description).toContain("working within the county");
  expect(i?.description).toContain("1.5%");
  expect(i?.description).toContain("3%");
  expect(i?.description).toContain("January 1, 2028, not 2027");
  expect(i?.nextDue).toBeUndefined();
  expect(get({ ...base, county: "Washington" }, 6)).toBeUndefined();
});
it("W2 required for withholding or local high earners even opting out, separate from reconciliation", () => {
  for (const role of [shs, pfa, shsw2, pfaw2]) {
    const i = get({ ...base, activities: [role] }, 7);
    expect(i?.description).toContain("and separately");
    expect(i?.description).toContain("opt out");
    expect(i?.description).toContain("$2,500 per jurisdiction");
    expect(i?.nextDue).toBeUndefined();
  }
  expect(get({ ...base, county: "Washington", activities: [pfaw2] }, 7)).toBeUndefined();
  expect(get({ ...base, activities: [shsw2] }, 8)).toBeUndefined();
});
it("explicit local withholding role has verified 2027 weekend-adjusted recurring return dates", () => {
  const p = { ...base, activities: [shs, pfa] };
  const i = get(p, 8);
  expect(i?.description).toContain("$100 per jurisdiction");
  expect(i?.description).toContain("within 30 days of final payroll");
  expect(
    buildCalendar(p, { from: asOf, to: "2027-12-31" })
      .events.filter((e) => e.title === names[8])
      .map((e) => e.date),
  ).toEqual(["2027-02-01", "2027-04-30", "2027-08-02", "2027-11-01"]);
  expect(get({ ...base, county: "Washington", activities: [pfa] }, 8)).toBeUndefined();
  expect(toICS(buildCalendar(base, { from: asOf, to: "2027-12-31" }).events)).not.toContain(names[8]);
});
it("actual nonresidential city utility account holder, excluding Superfund/Flood Safety charges", () => {
  const i = get({ ...base, activities: [tuf] }, 9);
  expect(i?.description).toContain("4.3%");
  expect(i?.description).toContain("excluding Portland Harbor Superfund and Flood Safety");
  expect(i?.description).toContain("no universal monthly due date");
  expect(i?.nextDue).toBeUndefined();
  expect(get(base, 9)).toBeUndefined();
  expect(get({ ...base, activities: [tuf], inUnincorporatedArea: true }, 9)).toBeUndefined();
  expect(get({ ...base, activities: [tuf], city: "Gresham" }, 9)).toBeUndefined();
});
it("every exact bilingual title and description is localized with source/metadata preserved", () => {
  const ps = [
    { ...base, activities: [metro, shs, pfa, shsw2, pfaw2, tuf] },
    { ...base, city: "Gresham" },
  ];
  const seen = new Set();
  for (const p of ps) {
    const r = evaluate(p, { asOf }),
      loc = localize(r, es);
    for (const i of r.items.filter(relevant)) {
      const si = loc.items.find((x) => x.id === i.id);
      const tk = Object.keys(en).find((k) => en[k] === i.title),
        dk = Object.keys(en).find((k) => en[k] === i.description);
      expect(si?.title).toBe(tr[tk ?? ""]?.text);
      expect(si?.description).toBe(tr[dk ?? ""]?.text);
      expect(si?.url).toEqual(i.url);
      expect(si?.nextDue).toEqual(i.nextDue);
      seen.add(i.title);
    }
  }
  expect(seen.size).toBe(10);
  expect(planLaunch(ps[0]!, { startDate: asOf }).result.items.filter(relevant)).toHaveLength(9);
});
it.each<BusinessProfile>([
  {
    ...base,
    state: "WA",
    county: "Clark",
    city: "Vancouver",
    activities: [metro, shs, pfa, shsw2, pfaw2, tuf],
    annualRevenue: 9000000,
  },
  {
    ...base,
    state: "OR",
    county: "Lane",
    city: "Eugene",
    activities: [metro, shs, pfa, shsw2, pfaw2, tuf],
    annualRevenue: 9000000,
  },
])("does not infer local tax from remote profile %#", (p) => expect(all(p)).toHaveLength(0));

it("retains final-payroll reconciliation check even after all employees leave", () => {
  const i = get({ ...base, employeeCount: 0, activities: [shs] }, 8);
  expect(i?.description).toContain("within 30 days of final payroll");
  expect(i?.kind).toBe("prompt");
  expect(i?.nextDue).toBeUndefined();
});
