import type { Presence } from "../types";

interface QuarterlyPayrollReport {
  description: string;
  url: string[];
  formId?: string;
  weekendRollForward?: true;
  deadline?: string;
}

export const quarterlyPayrollReports: Partial<Record<Presence["state"], QuarterlyPayrollReport>> = {
  AZ: {
    description:
      "File Arizona’s UC-018 quarterly through the Tax and Wage System or another approved method. File a zero-wage report if no wages were paid in the quarter. The report and tax payment have the same due date.",
    url: [
      "https://des.az.gov/content/reporting-wages-and-paying-taxes-schedule",
      "https://des.az.gov/content/arizona-unemployment-tax-and-wage-system-filing-tax-and-wage-reports",
    ],
    formId: "UC-018",
    weekendRollForward: true,
  },
  CO: {
    description:
      "Submit the wage detail and monthly employment counts in MyUI Employer+ and pay any premium due. If you are liable but paid no wages in the quarter, submit a zero-wage report.",
    url: ["https://www.coloradosos.gov/CCR/GenerateRulePdf.do?ruleVersionId=11805#page=27"],
    weekendRollForward: true,
  },
  KY: {
    description:
      "File the Kentucky quarterly unemployment wage and tax report and pay any contribution due when you file. If the due date falls on a weekend or legal holiday, file and pay by the next business day.",
    url: ["https://ui.ky.gov/Redesign/ResourcePages/PenaltyAndInterest.aspx"],
    weekendRollForward: true,
  },
  MA: {
    description:
      "Use Unemployment Services for Employers to file the employment and wage detail report by 3 p.m. and pay any DUA balance by 5 p.m. on the applicable due date.",
    url: [
      "https://www.mass.gov/how-to/submit-employment-and-wage-detail-report",
      "https://www.mass.gov/doc/the-employers-guide-to-unemployment-insurance/download#page=13",
    ],
    weekendRollForward: true,
    deadline: "Quarterly: file by 3 p.m. and pay by 5 p.m. on the applicable due date",
  },
  NY: {
    description:
      "Electronically file one NYS-45 combining withholding, wage reporting and unemployment insurance, including when a liable employer owes no unemployment contributions. Do not wait for NYS-45 to remit withholding when a payroll brings accumulated withholding to $700 or more; the ordinary NYS-1 deadline is 3 or 5 business days. PrompTax filers use their assigned electronic schedule instead of filing a separate NYS-1.",
    url: ["https://www.tax.ny.gov/bus/wt/duedates.htm", "https://www.tax.ny.gov/bus/wt/file_methods.htm"],
    formId: "NYS-45",
    weekendRollForward: true,
  },
  OR: {
    description:
      "File the combined Form OQ in Frances Online. It reports Oregon withholding and unemployment insurance and, where applicable, transit taxes, the Workers’ Benefit Fund and Paid Leave Oregon. The Form OQ filing deadline does not replace an earlier withholding deposit deadline.",
    url: ["https://www.oregon.gov/dor/programs/businesses/pages/withholding-and-payroll-tax.aspx"],
    formId: "OQ",
    weekendRollForward: true,
  },
  UT: {
    description:
      "Use Utah’s employer portal to submit the quarterly wage list and contribution report and pay any contribution due. Continue to file a zero-wage report when no wages were paid until the department closes the account or confirms you are exempt from reporting.",
    url: [
      "https://jobs.utah.gov/UI/Employer/Public/Questions/QuarterlyReporting.aspx",
      "https://le.utah.gov/xcode/Title68/Chapter3/C68-3-S8.5_1800010118000101.pdf",
    ],
    weekendRollForward: true,
  },
  VA: {
    description:
      "File the Virginia FC-20 tax report and FC-21 payroll report electronically unless VEC has approved a waiver. The report must be submitted by midnight on the filing deadline. Use the VEC’s employer services, eForm or Web Upload.",
    url: ["https://vec.virginia.gov/faqs?category=unemployment"],
    formId: "FC-20 / FC-21",
    weekendRollForward: true,
  },
  WA: {
    description:
      "File a quarterly unemployment tax and wage report even without payroll while your ESD account is active. This is separate from the Paid Leave and WA Cares report.",
    url: [
      "https://esd.wa.gov/employer-requirements/quarterly-reports/how-file-your-quarterly-tax-and-wage-reports",
      "https://apps.leg.wa.gov/WAC/default.aspx?cite=192-310-020",
    ],
    weekendRollForward: true,
  },
  WI: {
    description:
      "Report employee wage detail in addition to filing the quarterly contribution report. File the quarterly report even if there was no payroll while subject to Wisconsin unemployment insurance law.",
    url: ["https://dwd.wisconsin.gov/ui201/t4201", "https://dwd.wisconsin.gov/ui201/w1201"],
    weekendRollForward: true,
  },
};
