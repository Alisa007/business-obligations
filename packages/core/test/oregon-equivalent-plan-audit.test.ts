import { buildCalendar, evaluate, localize, planLaunch, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import dutyRows from "../data/duties/OR.json";
import enMessages from "../src/locales/en/messages/local.json";
import esMessages from "../src/locales/es/messages/local.json";
import { expect, it } from "vitest";
const base: BusinessProfile = {
  state: "OR",
  city: "Portland",
  county: "Multnomah",
  entityType: "llc",
  isFormed: true,
  employeeCount: 1,
};
const asOf = "2027-01-02";
const applicant = "or-equivalent-leave-plan-applicant";
const approved = "or-equivalent-leave-plan-approved";
const self = "or-equivalent-leave-plan-employer-administered";
const ended = "or-equivalent-leave-plan-ended";
const prefixes = [
  "apply",
  "reapproval",
  "solvency",
  "coverage",
  "benefits",
  "funds",
  "claims",
  "reports",
  "records",
  "end",
];
const isNew = (i: { id: string }) => i.id.includes("state.oregon-equivalent-plan:OR:or.equivalent-plan-");
const found = (p: BusinessProfile) => evaluate(p, { asOf }).items.filter(isNew);
const seeds = dutyRows.filter((r) => "id" in r && r.id.startsWith("equivalent-plan-"));
const en = enMessages as Record<string, string>;
const español = esMessages as Record<string, { text: string; of: string }>;
it.each(prefixes)("matches complete bilingual %s operation and official primary sources", (k) => {
  const p = { ...base, activities: [applicant, approved, self] };
  const result = evaluate(p, { asOf });
  const i = result.items.find((x) => isNew(x) && x.id.endsWith("equivalent-plan-" + k));
  const seed = seeds.find((x) => "id" in x && x.id === "equivalent-plan-" + k);
  expect(i?.title).toBe(seed && "title" in seed ? seed.title : undefined);
  expect(i?.description).toBe(en["or-equivalent-plan-" + k + "-description"]);
  expect(i?.url).toContain("https://secure.sos.state.or.us/oard/viewCompDocument.action?compDocRsn=1565");
  expect(i?.url?.length).toBeGreaterThanOrEqual(2);
  expect(i?.state).toBe("OR");
  expect(i?.kind).toBe("prompt");
  expect(i?.verificationLevel).toBe("requirement");
  expect(i?.frequency).toBe("ongoing");
  expect(i?.nextDue).toBeUndefined();
  const localized = localize(result, es).items.find((x) => x.id === i?.id);
  expect(localized?.title).toBe(español["or-equivalent-plan-" + k + "-title"]?.text);
  expect(localized?.description).toBe(español["or-equivalent-plan-" + k + "-description"]?.text);
  expect(localized?.url).toEqual(i?.url);
});
it.each([
  [[applicant], ["apply", "coverage", "benefits", "funds"]],
  [
    [applicant, self],
    ["apply", "solvency", "coverage", "benefits", "funds"],
  ],
  [[approved], ["reapproval", "coverage", "benefits", "funds", "claims", "reports", "records", "end"]],
  [
    [approved, self],
    ["reapproval", "solvency", "coverage", "benefits", "funds", "claims", "reports", "records", "end"],
  ],
  [[ended], ["records", "end"]],
  [
    [ended, self],
    ["records", "end"],
  ],
  [[self], []],
  [[], []],
  [[applicant, approved, self], prefixes],
] as [string[], string[]][])("scopes exact roles %j independently", (activities, expected) => {
  const p = { ...base, activities };
  const items = found(p);
  expect(items.map((i) => i.id.split("or.equivalent-plan-")[1]).sort()).toEqual([...expected].sort());
  expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
  expect(
    evaluate(p, { asOf }).items.filter(
      (i) => i.id.startsWith("state.duties") && i.id.includes("or.equivalent-plan-"),
    ),
  ).toHaveLength(0);
  const cal = buildCalendar(p, { from: asOf, to: "2027-12-31" });
  expect(cal.events.filter((i) => i.itemId.includes("or.equivalent-plan-"))).toHaveLength(0);
  expect(toICS(cal.events)).not.toContain("equivalent plan approval");
  expect(planLaunch(p, { startDate: asOf }).result.items.filter(isNew)).toHaveLength(items.length);
});
it.each<BusinessProfile>([
  { ...base, employeeCount: 0, activities: [applicant] },
  {
    ...base,
    state: "WA",
    city: "Seattle",
    county: "King",
    employeeCount: 0,
    multistate: [{ state: "OR", employeeCount: 1 }],
    activities: [approved, self],
  },
  { ...base, state: "WA", city: "Seattle", county: "King", employeeCount: 0, activities: [ended] },
])("retains explicit Oregon-specific plan roles without fabricating payroll scope %#", (p) => {
  expect(found(p).length).toBeGreaterThan(0);
  expect(found(p).every((i) => i.state === "OR")).toBe(true);
});
it.each<BusinessProfile>([
  { ...base, employeeCount: 100 },
  { ...base, employeeCount: 0 },
  {
    ...base,
    state: "WA",
    city: "Seattle",
    county: "King",
    employeeCount: 0,
    multistate: [{ state: "OR", employeeCount: 100 }],
  },
  { ...base, state: "WA", city: "Seattle", county: "King", multistate: [{ state: "OR", salesUsd: 100000 }] },
])("does not infer equivalent-plan role from staff or sales %#", (p) => expect(found(p)).toHaveLength(0));

it("preserves independent payroll, employer operations, vendor, lodging and construction applicability", () => {
  const outside: BusinessProfile = {
    ...base,
    state: "TX",
    city: "Austin",
    county: "Travis",
    employeeCount: 0,
    activities: [
      "or-state-contract-large-provider",
      "or-transient-lodging-intermediary",
      "or-construction-labor-user",
      "or-2026-or-wr-filer",
    ],
  };
  expect(found(outside)).toHaveLength(0);
  const mixed = { ...outside, activities: [...(outside.activities ?? []), approved, self] };
  const result = evaluate(mixed, { asOf });
  expect(found(mixed)).toHaveLength(9);
  expect(result.items.filter((i) => !isNew(i))).toEqual(evaluate(outside, { asOf }).items);
  expect(
    result.items.filter((i) => i.id.startsWith("state.employer-mandates:OR:or.paid-leave-")),
  ).toHaveLength(0);
  const staffed = { ...mixed, multistate: [{ state: "OR", employeeCount: 1 }] };
  expect(found(staffed)).toHaveLength(9);
  expect(
    evaluate(staffed, { asOf }).items.filter((i) =>
      i.id.startsWith("state.employer-mandates:OR:or.paid-leave-"),
    ),
  ).toHaveLength(10);
});
