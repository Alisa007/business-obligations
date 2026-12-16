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
  AL: {
    url: "https://workforce.alabama.gov/employers/new-hires/",
    description:
      "Report new hires and recalled employees to Workforce Alabama within 7 days of hire or return. Alabama does not require reporting independent contractors as new hires.",
  },
  AZ: {
    url: "https://des.az.gov/services/child-and-family/child-support/employers",
    description:
      "Report employees who reside or work in Arizona to the Arizona New Hire Reporting Center within 20 days of hire, rehire, or return to work after a layoff, furlough, separation, unpaid leave, or termination. See A.R.S. § 23-722.01 for the separate twice-monthly schedule for electronic or magnetic reports.",
  },
  GA: {
    url: "https://dol.georgia.gov/faqs-employers/employers-faqs-laws-and-regulations",
    description:
      "Report new and rehired employees to the Georgia State New Hire Reporting System within 10 days of hire, even if an employee works only one day and leaves before the report is filed.",
  },
  IA: {
    url: "https://workforce.iowa.gov/employers/unemployment-insurance/reporting-hires",
    description:
      "Report new and rehired employees to Iowa’s Centralized Employee Registry within 15 days of hire or rehire. Electronic or magnetic reports may instead be transmitted 12 to 16 days apart. A return after at least six consecutive weeks of termination counts as a rehire under Iowa Code chapter 252G.",
  },
  IN: {
    url: "https://www.in.gov/dwd/indiana-unemployment/employers/employer-guide/unemployer-insurance-employer-guide/new-hire-reporting/",
    description:
      "Report new hires and rehires electronically to the Indiana New Hire Reporting Center within 20 days of the hire or rehire date.",
  },
  ME: {
    url: "https://legislature.maine.gov/statutes/19-A/title19-Asec2154.html",
    description:
      "Report new hires and qualifying rehires to Maine DHHS within 7 days of their first paid workday; a rehire qualifies after at least 60 consecutive days of separation. For covered independent contractors providing services in Maine, report within 7 days of the earlier of contracting for aggregate payments of at least $2,500 in a year or first making aggregate payments reaching $2,500 in a year.",
  },
  MN: {
    url: "https://dcyf.mn.gov/work-employers",
    description:
      "Report covered new hires and rehires to Minnesota within 20 calendar days. Minnesota state agencies and political subdivisions must report their independent contractors; reporting qualifying contractors is voluntary for private employers under Minn. Stat. § 142A.29.",
  },
  NH: {
    url: "https://gc.nh.gov/rsa/html/XXIII/282-A/282-A-117-a.htm",
    description:
      "Report hires and rehires to New Hampshire Employment Security within 20 days. Also report contracts with individuals for services in New Hampshire other than casual labor when expected reimbursement exceeds $2,500. The 20-day period starts on the contract date; electronic or magnetic reports follow the separate twice-monthly schedule.",
  },
  RI: {
    url: "https://ocss.ri.gov/employer-info/new-hire-reporting",
    description:
      "Report hires and rehires to the Rhode Island New Hire Registry within 14 days if reporting on a W-4 or equivalent. If reporting electronically or magnetically, R.I. Gen. Laws § 15-24-5 provides for twice-monthly reporting.",
  },
  WA: {
    url: "https://www.dshs.wa.gov/family-food-and-housing-services/child-support/employer-resources/new-hire-reporting",
    description:
      "Report new hires and rehires working in Washington to the Division of Child Support within 20 days of their start date. If an out-of-state employer transfers an existing employee into Washington, report the transfer as a new hire only when the employee will work under a different federal employer identification number.",
  },
  AK: {
    url: "https://dor.alaska.gov/docs/childsupportserviceslibraries/brochures/04-6610-employer-guide-to-reporting-09-2025.pdf",
    description:
      "Report newly hired or rehired employees to the Alaska Child Support Enforcement Division within 20 days. Its employer guide also calls for reporting an employee again if they must complete a new W-4. Do not report independent contractors as new hires in Alaska.",
  },
  CT: {
    url: "https://business.ct.gov/knowledge-base/articles/new-hire-reporting",
    description:
      "Report new hires and qualifying rehires to the Connecticut Department of Labor within 20 days of their first paid workday. Connecticut’s guidance for the approved secure FTP method calls for filing within 14 days of hiring and requires permission to use that method. Review the state’s separate rules for covered independent contractors.",
  },
  DE: {
    url: "https://newhire-reporting.com/de-newhire/faq.aspx",
    description:
      "Report newly hired and rehired employees to the Delaware State Directory of New Hires within 20 days of their start date. Use the current reporting website for individual submissions or file uploads. Its first-time filer instructions ask you to include new employees hired in the past 180 days; that is not an extension of the regular deadline.",
  },
  ID: {
    url: "https://www.labor.idaho.gov/Businesses/Report-New-Hires/",
    description:
      "Report new employees and those rehired after at least 60 days of separation to the Idaho Department of Labor within 20 days. Include your state unemployment insurance account number unless you are an exempt or non-covered employer.",
  },
  IL: {
    url: "https://ides.illinois.gov/employer-resources/taxes-reporting/new-hires",
    description:
      "Report new hires, qualifying rehires, and covered individuals under independent contractor arrangements to the Illinois New Hire Directory within 20 days of their start. Illinois counts a rehire after at least 60 consecutive days of separation under 820 ILCS 405/1801.1.",
  },
  MI: {
    url: "https://www.michigan.gov/mdhhs/adult-child-serv/child-sup/resources/employers/new-hire-reporting",
    description:
      "Report new hires and qualifying rehires to the Michigan New Hires Operation Center within 20 days of the first paid workday. Michigan’s Form 3281 instructions direct employers to use Form MI-W4 when reporting new hires with special exemptions.",
  },
  MS: {
    url: "https://www.mdhs.ms.gov/childsupport/employers/",
    description:
      "Report newly hired, rehired, and covered returning employees to the Mississippi State Directory of New Hires within 15 days. Report an employee who works only one day even if they leave before you send the report.",
  },
  NE: {
    url: "https://dhhs.ne.gov/Pages/Child-Support-Employer-New-Hire.aspx",
    description:
      "Report new hires and rehires to Nebraska DHHS within 20 days, or follow the authorized electronic or magnetic batch schedule. Nebraska’s New Hire Reporting Act includes independent contractors without a minimum compensation threshold. A temporary layoff of less than 60 days is not a termination for the rehire rule.",
  },
  TX: {
    url: "https://www.texasattorneygeneral.gov/child-support/employers/new-hire-reporting",
    description:
      "Report new hires and rehires to the Texas Attorney General’s reporting portal within 20 calendar days of the first day they earn wages. The state asks first-time filers to report hires from the previous 90 days. Filing a quarterly wage report does not replace this report.",
  },
  VT: {
    url: "https://legislature.vermont.gov/statutes/section/33/041/04110",
    description:
      "Report new hires to the Vermont Department of Labor within 10 calendar days of their first day performing paid work. Report rehires after at least 60 consecutive days of separation. Use Employer e-Services where practicable or an approved Department of Labor form.",
  },
};
