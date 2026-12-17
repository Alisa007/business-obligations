import { buildCalendar, evaluate, localizeText, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import { expect, it } from "vitest";

// quarterly-payroll-audit-254.test.ts
{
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
}

// quarterly-payroll-audit-256.test.ts
{
  const rows = [
    [
      "ID",
      "Boise",
      "Ada",
      "quarter with no wages",
      "trimestre sin salarios",
      "labor.idaho.gov",
      "2027-02-01",
    ],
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
}
