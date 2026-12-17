interface PaidLeaveFiling {
  description: string;
  url: string[];
  timing: "end" | "month" | "day30" | "shared" | "ongoing" | "registration";
}

export const paidLeaveFilings: Partial<Record<string, PaidLeaveFiling>> = {
  CT: {
    description:
      "Employers withhold 0.5% up to the Social Security wage cap. Contributions are due at quarter end, with no penalty or interest if paid by the end of the following month.",
    url: ["https://www.ctpaidleave.org/remit-contributions"],
    timing: "end",
  },
  CO: {
    description:
      "File and pay through My FAMLI+ by the end of the month after each quarter. State-plan premiums are 0.88% in 2026 and 0.86% in 2027. Employers with fewer than 10 employees do not pay the employer share.",
    url: ["https://content.govdelivery.com/accounts/CODLE/bulletins/42ffc1a"],
    timing: "month",
  },
  DC: {
    description:
      "Pay the employer-only leave tax by the end of the month after each quarter; do not withhold it from employees. The District lists 0.75% for 2026 wages.",
    url: ["https://dcpaidfamilyleave.dc.gov/employer-information/"],
    timing: "month",
  },
  DE: {
    description:
      "Most employers with 10–24 Delaware employees provide parental leave only; 25 or more provide full coverage. File hours and wages in LaborFirst and pay any public-plan contributions within 30 days after quarter end.",
    url: [
      "https://labor.delaware.gov/laborfirst/hours-wage-reporting-knowledge-base/",
      "https://labor.delaware.gov/delaware-paid-leave/",
    ],
    timing: "day30",
  },
  MA: {
    description:
      "File in MassTaxConnect by the end of the month after each quarter. In 2027, employers with 25 or more covered individuals remit 0.88%, including a 0.42% employer family-leave share; smaller employers remit 0.46% with no required employer share.",
    url: [
      "https://www.mass.gov/info-details/paid-family-and-medical-leave-employer-contribution-rates-and-calculator",
      "https://www.mass.gov/regulations/830-CMR-175m81-administration-and-collection-of-paid-family-and-medical-leave-contributions",
    ],
    timing: "month",
  },
  ME: {
    description:
      "File and remit by the end of the month after each quarter. Through 2027, employers with at least 15 employees remit 1% of covered wages and smaller employers remit 0.5%; employee withholding cannot exceed 0.5%.",
    url: ["https://www1.maine.gov/paidleave/docs/2026/employers/faq/employerFAQenglish.pdf"],
    timing: "month",
  },
  MN: {
    description:
      "Use the same quarterly wage detail report for Paid Leave and unemployment insurance. Pay each premium separately by the same due date. In 2027, Paid Leave is 0.88%, or 0.66% for employers assigned the small-employer rate.",
    url: [
      "https://mn.gov/uimn/employers/paid-leave/small-employer-premiums.jsp",
      "https://ui.mn.gov/employers/wages-taxes/reports-payments/due-dates.jsp",
    ],
    timing: "shared",
  },
  NJ: {
    description:
      "Most employers remit with NJ-927 by the 30th of the month after each quarter. In 2027, state-plan employee TDI and FLI are each 0.24% on up to $177,100. The assigned employer TDI rate uses a separate wage base.",
    url: ["https://nj.gov/labor/ea/employer-services/rate-info/"],
    timing: "day30",
  },
  NY: {
    description:
      "Maintain statutory disability and Paid Family Leave coverage through an insurer or approved self-insurance. In 2027 employers may withhold 0.452% for Paid Family Leave, capped at $451.81 per worker.",
    url: [
      "https://docs.paidfamilyleave.ny.gov/content/main/PressRe/paid-family-leave-2027.jsp",
      "https://www.wcb.ny.gov/content/main/DisabilityBenefits/employer-disability-benefits.jsp",
    ],
    timing: "ongoing",
  },
  MD: {
    description:
      "Register with at least one covered Maryland employee; a sole owner who is also the only employee is excluded. State-plan deductions start in January 2027; the first report and payment are due April 30, 2027. Benefits begin in January 2028.",
    url: [
      "https://paidleave.maryland.gov/employers/make-contributions/",
      "https://paidleave.maryland.gov/employers/",
    ],
    timing: "registration",
  },
};
