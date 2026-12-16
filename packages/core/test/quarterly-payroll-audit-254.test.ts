import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const checks = [
  [
    "AZ",
    "UC-018",
    "informe sin salarios",
    "2027-02-01",
    "https://des.az.gov/content/reporting-wages-and-paying-taxes-schedule",
  ],
  [
    "CO",
    "monthly employment counts",
    "cifras mensuales de empleo",
    "2027-02-01",
    "https://www.coloradosos.gov/CCR/GenerateRulePdf.do?ruleVersionId=11805#page=27",
  ],
  [
    "KY",
    "contribution due when you file",
    "al presentarlo",
    "2027-02-01",
    "https://ui.ky.gov/Redesign/ResourcePages/PenaltyAndInterest.aspx",
  ],
  [
    "MA",
    "report by 3 p.m.",
    "3 p. m.",
    "2027-02-01",
    "https://www.mass.gov/how-to/submit-employment-and-wage-detail-report",
  ],
  [
    "NY",
    "one NYS-45",
    "un solo formulario NYS-45",
    "2027-02-01",
    "https://www.tax.ny.gov/bus/wt/duedates.htm",
  ],
  [
    "OR",
    "combined Form OQ",
    "formulario combinado OQ",
    "2027-02-01",
    "https://www.oregon.gov/dor/programs/businesses/pages/withholding-and-payroll-tax.aspx",
  ],
  [
    "UT",
    "quarterly wage list",
    "lista trimestral de salarios",
    "2027-02-01",
    "https://jobs.utah.gov/UI/Employer/Public/Questions/QuarterlyReporting.aspx",
  ],
  [
    "VA",
    "FC-20 tax report",
    "informe tributario FC-20",
    "2027-02-01",
    "https://vec.virginia.gov/faqs?category=unemployment",
  ],
  [
    "WA",
    "while your ESD account is active",
    "cuenta del ESD esté activa",
    "2027-02-01",
    "https://esd.wa.gov/employer-requirements/quarterly-reports/how-file-your-quarterly-tax-and-wage-reports",
  ],
  ["WI", "in addition to", "además de presentar", "2027-02-01", "https://dwd.wisconsin.gov/ui201/t4201"],
] as const;

const asOf = "2026-12-20";
const profile = (state: BusinessProfile["state"]): BusinessProfile => ({
  state,
  city: "Sampletown",
  county: "Sample",
  entityType: "llc",
  isFormed: true,
  employeeCount: 4,
});

const get = (state: BusinessProfile["state"]) =>
  evaluate(profile(state), { asOf }).items.find((row) =>
    row.title.startsWith("File wage reports and pay unemployment insurance"),
  );

it.each(checks)(
  "uses the sourced %s quarterly payroll process and date",
  (state, en, translated, due, source) => {
    const item = get(state);
    expect(item?.description).toContain(en);
    expect(item?.url).toContain(source);
    expect(item?.nextDue).toBe(due);
    const spanish = localizeText(item!.description, es);
    expect(spanish).toContain(translated);
    expect(spanish).not.toContain("Quarterly wage report");
    const events = buildCalendar(profile(state), { from: "2027-01-31", to: "2027-02-01" }).events.filter(
      (row) => row.itemId === item?.id,
    );
    expect(events.map((row) => row.date)).toEqual([due]);
    expect(toICS(events)).toContain(`DTSTART;VALUE=DATE:${due.replaceAll("-", "")}`);
    expect(spanish).toContain("feriados legales");
    expect(toICS(events)).not.toContain("DTSTART;VALUE=DATE:20270131");
    if (state !== "MA") {
      expect(item?.deadline).toContain("legal holidays");
    }
  },
);

it("distinguishes Massachusetts filing and payment cutoffs", () => {
  const report = get("MA");
  expect(report?.deadline).toContain("file by 3 p.m. and pay by 5 p.m.");
  expect(localizeText(report!.deadline!, es)).toContain("5 p. m.");
});

it("does not assign the NYS-1 deposit a quarterly due date or imply a separate annual withholding reconciliation", () => {
  const result = evaluate(profile("NY"), { asOf });
  const registration = result.items.find((item) =>
    item.title.startsWith("Register for state income tax withholding"),
  );
  expect(registration?.description).toContain("quarterly NYS-45");
  expect(registration?.description).not.toContain("annual reconciliation");
  expect(get("NY")?.description).toContain("PrompTax filers");
  expect(result.items.some((item) => item.formId === "NYS-1" && !!item.nextDue)).toBe(false);
});

it("shows the same combined Oregon filing date on both related cards", () => {
  const result = evaluate(profile("OR"), { asOf });
  const paidLeave = result.items.find((item) => item.title === "Paid Leave Oregon contributions");
  expect(paidLeave?.nextDue).toBe(get("OR")?.nextDue);
  expect(paidLeave?.description).toContain("not a separate return");
  expect(localizeText(paidLeave!.description, es)).toContain("no en una declaración separada");
});

it("does not alter generic dates in unaudited states or add employer records for a never-employer", () => {
  expect(get("HI")?.nextDue).toBe("2027-01-31");
  const result = evaluate({ ...profile("NY"), employeeCount: 0 }, { asOf });
  expect(result.items.some((item) => item.formId === "NYS-45")).toBe(false);
});
