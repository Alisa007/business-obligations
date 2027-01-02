import type { Presence } from "../types";

interface QuarterlyPayrollReport {
  description: string;
  url: string[];
  formId?: string;
  weekendRollForward?: true;
  deadline?: string;
  dueDay?: number;
}

export const quarterlyPayrollReports: Partial<Record<Presence["state"], QuarterlyPayrollReport>> = {
  AZ: {
    description:
      "File Arizona’s UC-018 quarterly through the Tax and Wage System or another approved method. File a zero-wage report if no wages were paid in the quarter. The report and tax payment have the same due date. For 2027 quarters, experience-rated employers allocate 3.15% of UI liability to the operating fund, not an extra charge; exclude that share from Form 940 credit.",
    url: [
      "https://des.az.gov/content/reporting-wages-and-paying-taxes-schedule",
      "https://des.az.gov/services/employment/unemployment-employer/unemployment-insurance-operating-fund",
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
  ID: {
    description:
      "File the quarterly unemployment tax report and pay any tax due through Idaho’s Employer Portal unless approved to file on paper. Covered employers must file a report even for a quarter with no wages.",
    url: [
      "https://www.labor.idaho.gov/wp-content/uploads/publications/UI_Tax_information.pdf#page=18",
      "https://www.labor.idaho.gov/wp-content/uploads/2024/07/UI-Tax_Rules_IDAPA_09.01.35.pdf#page=4",
    ],
    weekendRollForward: true,
  },
  IL: {
    description:
      "File the quarterly UI-3/40 and pay any contributions due. If you reported a cumulative total of 25 or more employees in the prior calendar year, file the quarterly report electronically and submit a separate wage-only report through MyTax Illinois for the first two months of each quarter. Those monthly reports do not include contribution payments.",
    url: [
      "https://ides.illinois.gov/employer-resources/taxes-reporting/monthly-wages.html",
      "https://ides.illinois.gov/employer-resources/taxes-reporting/quarterly-filing-requirements.html",
    ],
    formId: "UI-3/40",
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
  MD: {
    description:
      "File the quarterly contribution report through BEACON, including a report for a quarter without wages. A report due on Saturday or Sunday moves to the next business day; confirm the payment date separately. Reimbursable employers file reports but reimburse benefits instead of paying quarterly unemployment contributions.",
    url: [
      "https://labor.maryland.gov/employment/empguide/empguide.pdf#page=17",
      "https://labor.maryland.gov/unemployment-insurance/technical-support/employers.shtml",
      "https://regs.maryland.gov/us/md/exec/comar/09.32.01.09",
    ],
  },
  MI: {
    description:
      "Use MiUI to submit the Employer’s Quarterly Wage/Tax Report electronically and pay any unemployment tax due. File even if you have no payroll or cannot make a payment. If the 25th is a weekend or legal holiday, file and pay by the next business day.",
    url: [
      "https://www.michigan.gov/leo/bureaus-agencies/uia/tools/employer-help-center/submit-reports-and-payments",
      "https://www.michigan.gov/leo/bureaus-agencies/uia/employers/michigan-employer-advisor/2026/11/20/november",
    ],
    weekendRollForward: true,
    dueDay: 25,
    deadline: "Quarterly: January, April, July and October 25; weekends and legal holidays roll forward",
  },
  MN: {
    description:
      "Submit one electronic quarterly wage detail report used for both Minnesota Unemployment Insurance and Paid Leave. File even without covered wages while your employer account is active. Pay standard UI contributions and any applicable Paid Leave premium separately by the same due date. UI reimbursing employers instead follow the due date on their reimbursement bill.",
    url: [
      "https://ui.mn.gov/employers/wages-taxes/reports-payments/due-dates.jsp",
      "https://ui.mn.gov/uimn/employers/employer-account/reports-payments/quarterly-wage-detail-report.jsp",
    ],
    weekendRollForward: true,
  },
  MO: {
    description:
      "Use Missouri UInteract to file the quarterly Contribution and Wage Report and pay any contribution due. File even when you had no wages while your employer account is active, unless the Division has granted a reporting exemption.",
    url: [
      "https://labor.mo.gov/des/employers/quarterly-reports",
      "https://labor.mo.gov/faqs/knowledge-base/i-didnt-pay-wages-quarter-do-i-have-file-quarterly-cw-report-anyway",
      "https://labor.mo.gov/media/21246/download#page=19",
    ],
    weekendRollForward: true,
  },
  MT: {
    description:
      "File the quarterly unemployment wage report and pay any contributions due. Use UI eServices for Employers to file and pay electronically. If the due date is on a weekend or holiday, both are due the next business day.",
    url: [
      "https://uid.dli.mt.gov/_docs/contributions-bureau/employer-handbook.pdf#page=21",
      "https://uid.dli.mt.gov/employers/",
    ],
    weekendRollForward: true,
  },
  ND: {
    description:
      "File the quarterly Contribution and Wage Report and pay electronically using UI EASY or another approved electronic method. If Job Service has inactivated your account, still report and pay on any covered wages paid and notify the agency if you resume paying wages.",
    url: [
      "https://www.jobsnd.com/unemployment-business-tax/file-reports",
      "https://www.jobsnd.com/sites/www/files/documents/jsnd-documents/uiemployershandbookjsnd40362024.pdf#page=24",
    ],
    weekendRollForward: true,
  },
  NE: {
    description:
      "Use NEworks to submit Nebraska’s quarterly Combined Tax Report and wage details and pay any combined tax due. Submit a no-payroll report for a quarter in which your account remains liable but you paid no wages.",
    url: [
      "https://dol.nebraska.gov/UIBenefits/EmployerResources/NEworksEmployerResources",
      "https://dol.nebraska.gov/webdocs/Resources/Items/1_UI%20Tax%20Account%20Instruction%20guide.pdf#page=23",
      "https://dol.nebraska.gov/webdocs/getfile/a636a3c9-043c-4b0b-917d-d5d7b0be9564#page=5",
    ],
  },
  NV: {
    description:
      "Use Nevada’s Employer Self Service in NUI to submit your quarterly Contribution and Wage Report and pay unemployment tax due. Submit the online report even if you had no wages and owe no tax while the account remains active. Report every covered employee’s name, Social Security number, total gross wages including wages above the taxable cap, and tips separately (also included in gross wages). Enter the full- and part-time covered worker count for the pay period containing the 12th of each month. If employees cease or the business closes, notify the Division immediately in ESS; continue reports until the account is suspended or closed.",
    url: [
      "https://detr.nv.gov/Page/NUI_View_Quarterly_Reporting_Info",
      "https://www.leg.state.nv.us/NRS/NRS-612.html#NRS612Sec620",
    ],
    weekendRollForward: true,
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
      "File the combined Form OQ in Frances Online, including a zero report while liable. For Oregon workers subject to workers’ compensation or elected coverage, WBF/BEF in 2027 is 2.4¢ per hour actually worked (2.2¢ WBF plus 0.2¢ BEF; 2026 WBF was 1.8¢). Employers pay at least 1.2¢ and may withhold at most 1.2¢ per worked hour from employees in 2027. For untracked hours, use contract hours, another reasonable method, or the rule’s flat 40 hours/week (weekly or biweekly pay) or 173.33 hours/month (monthly or semimonthly pay); round employee deductions to the nearest cent each pay period. Report subject workers’ whole hours in OQ box 27 and combined rate in box 28; Form 132 hours may differ. Pay the combined assessment via Revenue Online under WBF; no separate BEF account or payment. Follow OAR 436-070-0020 for the applicable quarterly or permitted annual reporting schedule. DCBS says the HB 4027 lawsuit is pending and to pay BEF from January 1, 2027 unless notified otherwise. Earlier withholding deposits still apply.",
    url: [
      "https://www.oregon.gov/dor/programs/businesses/pages/withholding-and-payroll-tax.aspx",
      "https://www.oregon.gov/DCBS/wbf/Pages/BOLI-Expenses-Fund-frequently-asked-questions.aspx",
      "https://wcd.oregon.gov/laws/Documents/New_rules/070%20WBF%20January%201,%202027/070-26072-marked-2026-10-06.pdf",
      "https://www.oregonlegislature.gov/bills_laws/lawsstatutes/2026orlaw0030.pdf",
      "https://wcd.oregon.gov/laws/Pages/new-rules.aspx",
    ],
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
