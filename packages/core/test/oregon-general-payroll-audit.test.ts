import { expect, it } from "vitest";
import {
  buildCalendar,
  evaluate,
  localize,
  localizeText,
  planLaunch,
  toICS,
  type BusinessProfile,
} from "../src";
import { es } from "../src/locales/es";

const date = "2027-01-02";
const p: BusinessProfile = {
  state: "OR",
  county: "Multnomah",
  city: "Portland",
  entityType: "llc",
  employeeCount: 5,
  isFormed: true,
};
const get = (profile: BusinessProfile = p, asOf = date) => evaluate(profile, { asOf });
const rows = (profile: BusinessProfile = p, asOf = date) =>
  get(profile, asOf).items.filter((i) => i.id.startsWith("state.oregon-payroll-audit:"));
const row = (profile: BusinessProfile, key: string, asOf = date) =>
  rows(profile, asOf).find((i) => i.id.endsWith("or.payroll-audit-" + key));
const flags = [
  "or-2026-w2-filer",
  "or-2026-1099-nec-filer",
  "or-2026-other-iwire-filer",
  "or-2026-or-wr-filer",
];
const confirmed: BusinessProfile = { ...p, activities: flags };
const feb = "2027-02-01";

it("adds WBF coverage, calculation, actual report/payment route, and litigation caveat without duplicating OQ or changing UI rates", () => {
  const items = get().items.filter((i) => i.id === "state.employer:OR#2");
  expect(items).toHaveLength(1);
  const item = items[0]!;
  expect(item.description).toContain("2.4¢ per hour actually worked");
  expect(item.description).toContain("2.2¢ WBF plus 0.2¢ BEF");
  expect(item.description).toContain("subject to workers’ compensation or elected coverage");
  expect(item.description).toContain("173.33 hours/month");
  expect(item.description).toContain("Form 132 hours may differ");
  expect(item.description).toContain("no separate BEF account or payment");
  expect(item.description).toContain("lawsuit is pending");
  expect(item.description).toContain("unless notified otherwise");
  expect(item.cost).toMatchObject({ rate: 2.1, base: 58600 });
  expect(item.description).toContain("$58,600");
  expect(item.nextDue).toBe(feb);
  expect(localizeText(item.description, es)).toContain(
    "no abra una cuenta ni haga un pago BEF independiente",
  );
  expect(localizeText(item.description, es)).toContain("$58,600");
  const before = get(p, "2026-12-31").items.find((i) => i.id === item.id)!;
  expect(before.description).toContain("$56,700");
  expect(before.cost).toMatchObject({ rate: 2.4, base: 56700 });
  expect(localizeText(before.description, es)).toContain("$56,700");
});

it("adds actual Paid Leave size and grant exceptions without claiming a new 2027 rate or separate OQ", () => {
  const item = get().items.find((i) => i.title === "Paid Leave Oregon contributions")!;
  expect(item.description).toContain("$184,500");
  expect(item.description).toContain("$192,300");
  expect(item.description).toContain("previous calendar year’s monthly in-state and out-of-state");
  expect(item.description).toContain("excluding temporary replacements");
  expect(item.description).toContain("assistance grant within the last two years");
  expect(item.description).toContain("late payments through Frances Online");
  expect(localizeText(item.description, es)).toContain("subvención de asistencia en los dos últimos años");
  expect(item.nextDue).toBe(feb);
});

it("uses actual Oregon withholding certificate rather than assuming federal allowances and gives applicable due schedule", () => {
  const reg = get().items.find((i) => i.id === "state.employer:OR#1")!;
  expect(reg.description).toContain("Form OR-W-4");
  expect(reg.description).toContain("withhold 8%");
  expect(reg.description).toContain("before February 15");
  expect(reg.url).toContain(
    "https://www.oregon.gov/dor/forms/FormsPubs/withholding-tax-formulas_206-436_2027.pdf",
  );
  expect(localizeText(reg.description, es)).toContain("retenga el 8 %");
  const dep = row(p, "deposits")!;
  expect(dep.description).toContain("$50,000");
  expect(dep.description).toContain("$100,000 single-pay-period");
  expect(dep.description).toContain("within one banking day");
  expect(dep.description).toContain("EFT under OAR 150-316-0345");
  expect(dep.nextDue).toBeUndefined();
  expect(localizeText(dep.description, es)).toContain("un día bancario");
});

const facts = [
  ["w2", "separately from the federal SSA filing", "por separado del envío federal"],
  ["nec", "$2,000 federal reporting threshold", "umbral federal de $2,000"],
  ["other", "March 31, 2027", "31 de marzo de 2027"],
  ["format", "IRIS-formatted electronic 1099", "1099 de formato IRIS"],
  ["reconciliation", "even if reporting zero withholding", "aunque declare retenciones en cero"],
  ["final", "within 30 days of the final payroll", "dentro de 30 días de la última nómina"],
] as const;
it.each(facts)(
  "surfaces checked %s information and exact bilingual text for confirmed prior roles",
  (key, en, spanish) => {
    const item = row(confirmed, key)!;
    expect(item.description).toContain(en);
    expect(item.provenance).toMatchObject({ confidence: "checked", checkedOn: date });
    const loc = localize(get(confirmed), es).items.find((i) => i.id === item.id)!;
    expect(loc.description).toContain(spanish);
    expect(loc.reason).not.toBe(item.reason);
    expect(loc.title).not.toBe(item.title);
  },
);

it("only places confirmed 2026 filing roles on the exact Oregon dates; no guessed event dates or recurrence", () => {
  const all = rows(confirmed);
  expect(all).toHaveLength(7);
  expect(
    all
      .filter((i) => i.kind === "obligation")
      .map((i) => [i.formId ?? "other", i.nextDue])
      .sort(),
  ).toEqual(
    [
      ["1099-NEC", feb],
      ["OR-WR", feb],
      ["W-2", feb],
      ["other", "2027-03-31"],
    ].sort(),
  );
  expect(all.filter((i) => i.kind === "obligation").every((i) => !i.recurrence)).toBe(true);
  const from = date,
    to = "2029-12-31";
  const events = buildCalendar(confirmed, { from, to }).events.filter((e) =>
    e.itemId.includes("or.payroll-audit-"),
  );
  expect(events.map((e) => e.date)).toEqual([feb, feb, feb, "2027-03-31"]);
  const ics = toICS(events);
  expect((ics.match(/DTSTART;VALUE=DATE:20270201/g) ?? []).length).toBe(3);
  expect(ics).toContain("DTSTART;VALUE=DATE:20270331");
  expect(ics).not.toContain("RRULE:");
  expect(buildCalendar(p, { from, to }).events.filter((e) => e.itemId.includes("or.payroll-audit-"))).toEqual(
    [],
  );
  expect(rows(confirmed, "2027-04-01").every((i) => !i.nextDue)).toBe(true);
  expect(row(confirmed, "final")?.nextDue).toBeUndefined();
  const plan = planLaunch(confirmed, { startDate: date });
  expect(
    plan.result.items
      .filter((i) => i.id.includes("or.payroll-audit-") && i.nextDue)
      .map((i) => i.nextDue)
      .sort(),
  ).toEqual([feb, feb, feb, "2027-03-31"]);
});

it("keeps Oregon employees, contractor payments, explicit previous-year payers and closed accounts distinct", () => {
  expect(rows()).toHaveLength(5);
  expect(rows({ ...p, employeeCount: 0 })).toHaveLength(0);
  expect(rows({ ...p, employeeCount: 0, largestContractorPaymentUsd: 1999 })).toHaveLength(0);
  expect(rows({ ...p, employeeCount: 0, largestContractorPaymentUsd: 2000 })).toHaveLength(2);
  expect(rows({ ...p, employeeCount: 0, activities: ["or-2026-or-wr-filer"] })).toHaveLength(2);
  expect(rows({ ...p, employeeCount: 0, activities: ["or-payroll-ceased"] })).toHaveLength(1);
  expect(rows({ ...p, employeeCount: 0, activities: ["or-other-iwire-filer"] })).toHaveLength(2);
  expect(rows({ ...p, employeeCount: 0, activities: flags })).toHaveLength(6);
  const tx = { ...p, state: "TX", city: "Austin", county: "Travis" };
  expect(rows(tx)).toHaveLength(0);
  expect(
    rows({ ...tx, multistate: [{ state: "OR", salesUsd: 100000 }], largestContractorPaymentUsd: 2000 }),
  ).toHaveLength(0);
  expect(rows({ ...tx, multistate: [{ state: "OR", employeeCount: 1 }] })).toHaveLength(5);
  expect(rows({ ...tx, activities: ["or-2026-1099-nec-filer"] })).toHaveLength(2);
  expect(rows(p, "2026-12-31")).toHaveLength(0);
  expect(get(confirmed).items.filter((i) => i.id.includes("or.payroll-audit-"))).toHaveLength(7);
});

it("keeps Oregon payroll roles separate from previously verified Oregon vendor, lodging and construction routes", () => {
  const outside = { ...p, state: "TX", county: "Travis", city: "Austin", employeeCount: 0 } as const;
  const other = {
    ...outside,
    activities: [
      "or-state-contract-large-provider",
      "or-transient-lodging-intermediary",
      "or-construction-labor-user",
    ],
  };
  const payroll = { ...outside, activities: flags };
  const mixed = { ...outside, activities: [...other.activities, ...payroll.activities] };
  const duty = (profile: BusinessProfile) =>
    get(profile).items.filter((i) => i.ruleId === "state.duties" && i.state === "OR");
  expect(rows(other)).toHaveLength(0);
  expect(duty(payroll)).toHaveLength(0);
  expect(duty(other).length).toBeGreaterThan(0);
  expect(duty(mixed)).toEqual(duty(other));
  expect(rows(mixed)).toEqual(rows(payroll));
  expect(get(mixed).items.filter((i) => i.id.includes("or.payroll-audit-"))).toHaveLength(6);
  expect(
    buildCalendar(mixed, { from: date, to: "2027-12-31" })
      .events.filter((e) => e.itemId.includes("or.payroll-audit-"))
      .map((e) => e.date),
  ).toEqual([feb, feb, feb, "2027-03-31"]);
});
