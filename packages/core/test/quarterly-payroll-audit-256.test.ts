import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const rows = [
  ["ID", "Boise", "Ada", "quarter with no wages", "trimestre sin salarios", "labor.idaho.gov", "2027-02-01"],
  [
    "IL",
    "Chicago",
    "Cook",
    "first two months of each quarter",
    "dos primeros meses",
    "ides.illinois.gov",
    "2027-01-31",
  ],
  [
    "MD",
    "Rockville",
    "Montgomery",
    "confirm the payment date separately",
    "confirme por separado",
    "labor.maryland.gov",
    "2027-01-31",
  ],
  ["MI", "Lansing", "Ingham", "Use MiUI", "Use MiUI", "michigan.gov", "2027-01-25"],
  [
    "MN",
    "Minneapolis",
    "Hennepin",
    "one electronic quarterly wage detail report",
    "un solo informe",
    "ui.mn.gov",
    "2027-02-01",
  ],
  [
    "MO",
    "Columbia",
    "Boone",
    "unless the Division has granted",
    "concedido una exención",
    "labor.mo.gov",
    "2027-02-01",
  ],
  [
    "MT",
    "Billings",
    "Yellowstone",
    "UI eServices for Employers",
    "pago vencen el siguiente día hábil",
    "uid.dli.mt.gov",
    "2027-02-01",
  ],
  ["ND", "Fargo", "Cass", "inactivated your account", "desactivó su cuenta", "jobsnd.com", "2027-02-01"],
  ["NE", "Omaha", "Douglas", "no-payroll report", "informe sin nómina", "dol.nebraska.gov", "2027-01-31"],
  [
    "NV",
    "Reno",
    "Washoe",
    "even if you had no wages",
    "aunque no haya pagado salarios",
    "detr.nv.gov",
    "2027-02-01",
  ],
] as const;

const profile = (state: BusinessProfile["state"], city: string, county: string): BusinessProfile => ({
  state,
  city,
  county,
  entityType: "llc",
  isFormed: true,
  employeeCount: 4,
});

const get = (p: BusinessProfile, asOf = "2026-12-15") =>
  evaluate(p, { asOf }).items.find((row) =>
    row.title.startsWith("File wage reports and pay unemployment insurance"),
  );

it.each(rows)(
  "links and localizes the correct %s quarterly route and calendar date",
  (state, city, county, en, translated, domain, due) => {
    const p = profile(state, city, county);
    const item = get(p);
    expect(item?.description).toContain(en);
    expect(item?.url?.some((url) => new URL(url).hostname.endsWith(domain))).toBe(true);
    expect(item?.nextDue).toBe(due);
    const spanish = localizeText(item!.description, es);
    expect(spanish).toContain(translated);
    expect(spanish).not.toContain("Quarterly wage report");
    const events = buildCalendar(p, { from: "2027-01-20", to: "2027-02-03" }).events.filter(
      (row) => row.itemId === item?.id,
    );
    expect(events.map((row) => row.date)).toEqual([due]);
    expect(toICS(events)).toContain(`DTSTART;VALUE=DATE:${due.replaceAll("-", "")}`);
  },
);

it("uses Michigan's 25th-day schedule and rolls only weekend dates in its export", () => {
  const p = profile("MI", "Lansing", "Ingham");
  const item = get(p);
  const events = buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events.filter(
    (row) => row.itemId === item?.id,
  );
  expect(events.map((row) => row.date)).toEqual(["2027-01-25", "2027-04-26", "2027-07-26", "2027-10-25"]);
  expect(localizeText(item!.deadline!, es)).toContain("el día 25 de enero, abril, julio y octubre");
  expect(localizeText(item!.description, es)).toContain("feriados legales");
});

it("does not use current headcount as Illinois prior-year filing history", () => {
  const p = profile("IL", "Chicago", "Cook");
  expect(get(p)?.description).toContain("25 or more employees in the prior calendar year");
  expect(get({ ...p, employeeCount: 30 })?.description).toBe(get(p)?.description);
  expect(get({ ...p, employeeCount: 0 })).toBeUndefined();
  expect(get(p)?.formId).toBe("UI-3/40");
});

it("uses the same Minnesota filing deadline for the single wage report and separate premium", () => {
  const p = profile("MN", "Minneapolis", "Hennepin");
  const paidLeave = evaluate(p, { asOf: "2026-12-15" }).items.find(
    (row) => row.title.includes("Paid Leave") && row.category === "payment",
  );
  expect(paidLeave?.nextDue).toBe(get(p)?.nextDue);
  expect(paidLeave?.description).toContain("same quarterly wage detail report");
  expect(localizeText(paidLeave!.description, es)).toContain("por separado");
});
