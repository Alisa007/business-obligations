/** Verified state-specific reporting rules for the employer new-hire item.
 * Employee presence still controls when the existing item appears. Contractor guidance
 * does not assume the employer hired contractors or create a deadline without an event date.
 */
export const stateNewHire: Partial<Record<string, { url: string; description: string }>> = {
  MA: {
    url: "https://www.mass.gov/how-to/report-new-hires",
    description:
      "Report newly hired employees and independent contractors to the Massachusetts Department of Revenue within 14 days of their first day of work. Paid probation counts as work for this deadline.",
  },
  NJ: {
    url: "https://www.nj.gov/treasury/revenue/pdf/Legacy-Reg-Form.pdf#page=27",
    description:
      "Report new hires, rehires, returns to work, and covered contractors. New Jersey allows 15 days for electronic or magnetic reporting and 20 days for other methods. See N.J.A.C. 10:110-11.2 for who is covered.",
  },
  OR: {
    url: "https://www.doj.state.or.us/child-support/for-employers/report-new-hires/",
    description:
      "Report new and rehired employees to the Oregon Child Support Program within 20 days of hire or rehire. Also report newly engaged or reengaged individual contractors who must provide Form W-9 and are expected to work more than 20 days in a calendar year. The state has separate timing for approved bulk electronic transmissions.",
  },
  OH: {
    url: "https://codes.ohio.gov/ohio-revised-code/section-3121.893",
    description:
      "Report new hires and covered contractors to Ohio Job and Family Services within 20 days of the hire, engagement, reengagement, or resumption of services, as applicable. Ohio excludes contractors paid less than $2,500 per year and professionals providing services under their professional license; see Ohio Revised Code sections 3121.89–3121.893.",
  },
  FL: {
    url: "https://servicesforemployers.floridarevenue.com/Pages/how_to_report.aspx",
    description:
      "Report new or rehired employees within 20 days of the first paid workday, or use the authorized twice-monthly reporting schedule. Florida also requires reports for nonemployees paid $600 or more in a calendar year for business services. The ordinary contractor deadline is 20 days after the earlier of entering the qualifying contract or making the first payment requiring an information return.",
  },
  NY: {
    url: "https://www.tax.ny.gov/bus/wt/newhire.htm",
    description:
      "Report new and rehired employees working in New York within 20 calendar days of hire. For a newly hired nonresident noncitizen visa employee, the 20-calendar-day period begins when the employee receives a Social Security number. Report individuals with independent contractor arrangements exceeding $2,500 through the online center, not Form IT-2104.",
  },
  VA: {
    url: "https://www.dss.virginia.gov/empowering-families/employer-resources/reporting-new-hires-in-virginia/",
    description:
      "Report new and rehired employees to Virginia’s New Hire Reporting Center within 20 days of the employee’s start date. Virginia also requires reports for new independent contractors within 20 days of the start of the contract.",
  },
  CO: {
    url: "https://childsupport.colorado.gov/new-hire-reporting",
    description:
      "Report new hires within 20 calendar days of hire. If an employee’s first regularly scheduled payroll is after those 20 days, Colorado allows the report on that payroll date.",
  },
  WI: {
    url: "https://dwd.wisconsin.gov/ui/employer/newhire",
    description:
      "Report new employees within 20 days. Wisconsin also requires reports for employees who are rehired, recalled, or return after more than 60 unpaid days, including workers who stayed on the payroll during that break.",
  },
  OK: {
    url: "https://oklahoma.gov/oesc/employers/new-hire-reporting.html",
    description:
      "Report a new employee to the Oklahoma Employment Security Commission within 20 days of the first day of paid work. Do not report genuinely independent contractors as your employees; contractors report their own employees.",
  },
};
