import { stateInfo as info } from "../data";
import { EMPLOYER_ITEMS } from "../data/employers";
import { applicable } from "./local";
import { penaltyOf } from "../fee";
import { addDays } from "../iso";
import { stateNewHire } from "./state-new-hire";
import { paidLeaveFilings } from "./state-paid-leave";
import { quarterlyPayrollReports } from "./state-quarterly-payroll";
import type { ItemDraft, Presence, ResolvedProfile, Rule } from "../types";

const FREE = (note: string) => ({ basis: "free" as const, amount: 0, currency: "USD" as const, note });
const VARIES = (note: string) => ({ basis: "varies" as const, currency: "USD" as const, note });
const CONDITIONAL = { kind: "prompt", verificationLevel: "page_only" } as const;
const PA_NEW_HIRES = "https://business.pa.gov/operate/hiring-workers/new-hire-reporting-requirements/";
const QUARTERLY_MONTHS = "FREQ=YEARLY;BYMONTH=1,4,7,10";
const QUARTER_END = `${QUARTERLY_MONTHS};BYMONTHDAY=-1`;
const NEXT_MONDAY = ";X-WEEKEND=NEXT-MONDAY";
const BUSINESS_DAY_DEADLINE =
  "Quarter-end reporting: next month-end; weekends and legal holidays roll forward";
const CONFIRM_HOLIDAYS =
  "Confirm legal holidays with the filing agency; calendar dates adjust weekends only.";
const CA_EDD_REG = "https://edd.ca.gov/en/payroll_taxes/step-1-register-as-an-employer/";

export function employerRuleItems(x: Presence, p: ResolvedProfile) {
  const total = p.presence.reduce((count, at) => count + at.employeeCount, 0);
  return (EMPLOYER_ITEMS[x.state] ?? []).flatMap((it) => {
    const employeeCount =
      it.id === "ca.harassment-prevention-training"
        ? (p.californiaHarassmentCoveredWorkerCount ?? total)
        : it.id === "ca.job-posting-pay-scale"
          ? total
          : x.employeeCount;
    return applicable([it], { ...p, state: x.state, employeeCount });
  });
}

export function employerItems(x: Presence, p: ResolvedProfile): ItemDraft[] {
  const s = info(x.state);
  const n = x.employeeCount;
  const newHire = stateNewHire[x.state];
  const quarterlyReport = quarterlyPayrollReports[x.state];
  const rollWeekend = x.state === "CA" || x.state === "FL" || quarterlyReport?.weekendRollForward;
  const dueDay = quarterlyReport?.dueDay ?? -1;
  const quarterRRule = `${QUARTERLY_MONTHS};BYMONTHDAY=${String(dueDay)}${rollWeekend ? NEXT_MONDAY : ""}`;
  const quarterlyDeadline = quarterlyReport?.deadline ?? (rollWeekend ? BUSINESS_DAY_DEADLINE : undefined);
  const ui = s.unemployment;
  const uiParameters = ui.parametersSource;
  const reportSources = quarterlyReport?.url ?? s.links.uiRegistration;
  const uiSources = uiParameters ? [...new Set([...reportSources, uiParameters.url])] : reportSources;
  const rateDescription = ui.assignedRateOnly
    ? "use the contribution rate assigned to your employer account."
    : `${ui.newEmployerRate === null ? "new employers pay the industry average rate" : `new employers pay ${String(ui.newEmployerRate)}%`}, and experience-rated rates range from ${String(ui.minRate)}% to ${String(ui.maxRate)}%.`;
  const reason = `${String(n)} employee${n === 1 ? "" : "s"} in ${s.name}`;
  const items: ItemDraft[] = [
    {
      title: `Register for unemployment insurance (${s.name})`,
      category: "registration",
      jurisdiction: "state",
      state: x.state,
      authority: s.labor.name,
      description:
        x.state === "NV"
          ? "Generally register with Nevada Employment Security Division when you employ at least one covered worker and pay or owe $225 or more in wages in a calendar quarter. Acquisitions, continuing liability, FUTA and elective coverage have separate rules. Private household service has a $1,000 cash-wage threshold in a quarter of the current or prior calendar year; agricultural labor generally requires $20,000 cash wages in a quarter or 10 workers in 20 different weeks in the current or prior calendar year; qualifying nonprofits, certain family employment and other exclusions have special rules. Verify actual Nevada covered wages, not business-wide payroll or headcount alone."
          : "Employer account for state unemployment insurance contributions.",
      ...(x.state === "NV"
        ? {
            kind: "prompt" as const,
            verificationLevel: "requirement" as const,
            provenance: {
              confidence: "checked" as const,
              checkedOn: "2027-01-02",
              sources: [
                ...s.links.uiRegistration,
                "https://www.leg.state.nv.us/NRS/NRS-612.html#NRS612Sec055",
              ],
            },
          }
        : {}),
      cost: FREE("There is no fee to register; the tax is paid with the wage reports."),
      ...(x.state === "NV" ? {} : penaltyOf({ penalty: s.penalties.unemployment })),
      frequency: "once",
      reason,
      url:
        x.state === "NV"
          ? [...s.links.uiRegistration, "https://www.leg.state.nv.us/NRS/NRS-612.html#NRS612Sec055"]
          : s.links.uiRegistration,
    },
    {
      title: `File wage reports and pay unemployment insurance contributions (${s.name})`,
      category: "payment",
      jurisdiction: "state",
      state: x.state,
      authority: s.labor.name,
      description:
        `Quarterly wage report and contribution payment. ${s.name} taxes the first $${ui.wageBase.toLocaleString("en-US")} of each employee's wages (${String(ui.year)}); ${rateDescription}${ui.note ? ` ${ui.note}` : ""}` +
        (quarterlyReport ? ` ${quarterlyReport.description}` : "") +
        (quarterlyReport?.weekendRollForward ? ` ${CONFIRM_HOLIDAYS}` : ""),
      rrule: quarterRRule,
      ...(quarterlyDeadline ? { deadline: quarterlyDeadline } : {}),
      ...(quarterlyReport?.formId ? { formId: quarterlyReport.formId } : {}),
      ...(!ui.assignedRateOnly && ui.newEmployerRate !== null
        ? {
            cost: {
              basis: "percent" as const,
              rate: ui.newEmployerRate,
              base: ui.wageBase,
              estimate: true,
              note: "New-employer rate on wages up to the wage base, per employee; experience rating changes it after the first years.",
              currency: "USD" as const,
            },
          }
        : {}),
      ...penaltyOf({ penalty: s.penalties.unemployment }),
      reason,
      url: uiSources,
      ...(uiParameters
        ? {
            provenance: { confidence: "checked", checkedOn: uiParameters.checkedOn, sources: uiSources },
          }
        : {}),
    },
    {
      title:
        x.state === "CA"
          ? "Report new and qualifying rehired California employees (DE 34)"
          : `Report new hires to the ${s.name} new hire directory`,
      category: "filing",
      jurisdiction: "state",
      state: x.state,
      authority:
        x.state === "CA"
          ? "California Employment Development Department"
          : `${s.name} new hire reporting center`,
      description:
        x.state === "CA"
          ? "Report each new employee who works in California to EDD within 20 calendar days of their first day performing services for pay. Also report rehires after at least 60 consecutive days of separation within 20 calendar days of their return to paid work. File Form DE 34 through e-Services for Business or use the other EDD filing options."
          : (newHire?.description ??
            "Federal law requires reporting each new hire within 20 days of hire (some states require sooner)."),
      frequency: "per_event",
      cost: FREE("There is no fee to report a new hire."),
      ...penaltyOf({ penalty: s.penalties.newHire }),
      reason,
      ...(x.state === "CA" ? { formId: "DE 34" } : {}),
      url:
        x.state === "CA"
          ? ["https://edd.ca.gov/new_hire_reporting"]
          : x.state === "PA"
            ? [PA_NEW_HIRES]
            : [newHire?.url ?? "https://www.acf.hhs.gov/css/employers"],
    },
  ];
  if (x.state === "CA") {
    // California opens one payroll account for UI and withholding. Do not use headcount
    // or annual/global payroll as a substitute for California wages paid this quarter.
    const wages = p.californiaQuarterlyWagesUsd;
    const crossed = p.californiaPayrollThresholdDate;
    if (p.californiaPayrollRegistered || (wages !== undefined && wages <= 100 && !crossed)) {
      items.shift();
    } else {
      const confirmed = crossed !== undefined || (wages !== undefined && wages > 100);
      items[0] = {
        ...items[0]!,
        title: confirmed
          ? "Register for a California employer payroll tax account"
          : "Check whether to register for California employer payroll taxes",
        description:
          "A commercial employer registers with EDD within 15 days after paying more than $100 in wages in a calendar quarter. Household and other special employer types should check their own rules.",
        deadline: "Within 15 days after crossing the applicable wage threshold",
        url: [CA_EDD_REG],
        ...(confirmed ? {} : CONDITIONAL),
        ...(crossed ? { due: { type: "date", date: addDays(crossed, 15) } } : {}),
      };
    }
    // Continuing returns remain due for registered employers even in a low-wage quarter.
    const report = items.find((item) => item.category === "payment")!;
    report.description +=
      " File DE 9 and DE 9C even in quarters without payroll while the account remains open. File and pay electronically unless EDD has approved a DE 1245W waiver. For covered employers, pay California Employment Training Tax with UI: 0.1% on the first $7,000 per employee in 2026 and 2027. Check your EDD rate notice for exceptions.";
    report.deadline = BUSINESS_DAY_DEADLINE;
    report.url = [
      "https://edd.ca.gov/en/payroll_taxes/due_dates_calendar/",
      "https://edd.ca.gov/en/payroll_taxes/tax-rated-employers",
      "https://edd.ca.gov/en/payroll_taxes/e-file_and_e-pay_mandate_for_employers/",
    ];
    if (!p.californiaPayrollRegistered && !crossed && !(wages !== undefined && wages > 100)) {
      const index = items.indexOf(report);
      items[index] = {
        title: "Check whether California quarterly payroll returns apply",
        category: "filing",
        jurisdiction: "state",
        state: "CA",
        authority: s.labor.name,
        description:
          "Employers with an open EDD payroll tax account must file quarterly reports even if they did not pay wages that quarter.",
        frequency: "ongoing",
        reason,
        url: ["https://edd.ca.gov/en/payroll_taxes/required_filings_and_due_dates/"],
        ...CONDITIONAL,
      };
    }
  }
  if (x.state === "CA" && n === 0) {
    return items.filter((item) => item.category === "payment");
  }
  if (s.wageWithholding && x.state !== "CA") {
    items.splice(1, 0, {
      title: `Register for state income tax withholding (${s.name})`,
      category: "registration",
      jurisdiction: "state",
      state: x.state,
      authority: s.revenue.name,
      description:
        x.state === "NY"
          ? "Withhold applicable New York, New York City and Yonkers tax. Report it on the quarterly NYS-45 and use the New York withholding deposit instructions for remittance between returns."
          : x.state === "OR"
            ? "Register the Oregon payroll account (BIN) and withhold applicable Oregon income tax each pay period. Provide Form OR-W-4 for Oregon withholding allowances, or use a valid existing Oregon-only federal W-4 if still applicable; federal W-4 alone may not establish Oregon allowances. If no valid withholding statement or exemption certificate was provided, withhold 8% of employee wages under HB 2119. Use DOR’s withholding tax tables/formulas effective January 1, 2027 for 2027 pay, and the formula when state and federal allowances differ. Employees claiming exemption must renew their certificate before February 15 each applicable year; if renewal arrives late apply it prospectively, not by refunding withholding already remitted. Nonresident Oregon-work wages are generally subject, with the annual standard-deduction exception; verify the actual payee and work location. Remit on the assigned deposit schedule."
            : "Withhold state income tax from wages and remit on the assigned deposit schedule; file annual reconciliation and W-2s.",
      frequency: "once",
      cost: FREE("There is no fee to register; the tax withheld is remitted on the deposit schedule."),
      reason: `${s.name} levies income tax on wages; ${reason}`,
      url:
        x.state === "OR"
          ? [
              ...s.links.withholding,
              "https://www.oregon.gov/dor/forms/FormsPubs/withholding-tax-tables_206-430_2027.pdf",
              "https://www.oregon.gov/dor/forms/FormsPubs/withholding-tax-formulas_206-436_2027.pdf",
            ]
          : s.links.withholding,
    });
  }

  const wc = s.workersComp.trigger;
  const payroll = x.home ? p.annualPayroll : 0;
  const minEmployees =
    p.industry === "construction" && wc.constructionMinEmployees
      ? wc.constructionMinEmployees
      : wc.minEmployees;
  const fullTime = x.home ? p.fullTimeEmployeeCount : n;
  const wcRequired =
    (n >= minEmployees &&
      (wc.andAnnualPayrollOver === undefined || payroll > wc.andAnnualPayrollOver) &&
      (wc.andAnnualPayrollAtLeast === undefined || payroll >= wc.andAnnualPayrollAtLeast)) ||
    (wc.orAnnualPayroll !== undefined && x.home && n >= 1 && payroll >= wc.orAnnualPayroll) ||
    (wc.orFullTimeEmployees !== undefined && fullTime >= wc.orFullTimeEmployees);
  if (wcRequired) {
    items.push({
      title: wc.elective
        ? `Decide whether to subscribe to workers' compensation insurance (${s.name}; elective)`
        : `Carry workers' compensation insurance (${s.name})`,
      category: "insurance",
      jurisdiction: "state",
      state: x.state,
      authority: s.workersComp.agency,
      description: wc.elective
        ? `Coverage is optional for most private employers; non-subscribers lose common-law defenses in injury suits. Rule: ${s.workersComp.threshold}.`
        : s.workersComp.stateFund
          ? `Coverage must be purchased from the exclusive state fund. Required at: ${s.workersComp.threshold}.`
          : `Required at: ${s.workersComp.threshold}.`,
      frequency: "ongoing",
      cost: VARIES("The premium depends on payroll, job classifications and the insurer's rates."),
      ...penaltyOf({ penalty: s.penalties.workersComp }),
      reason: `${reason} meets the ${s.name} threshold (${s.workersComp.threshold})`,
      url: x.state === "CA" ? ["https://www.dir.ca.gov/dwc/faqs.html"] : s.links.laborPosters,
    });
  }

  const paidLeaveFiling = paidLeaveFilings[x.state];
  if (x.state === "MD" && paidLeaveFiling && n >= 1) {
    items.push({
      key: "md-famli",
      title: "Register for Maryland Family and Medical Leave Insurance",
      category: "registration",
      jurisdiction: "state",
      state: "MD",
      authority: "Maryland Department of Labor",
      description: paidLeaveFiling.description,
      frequency: "once",
      reason,
      url: paidLeaveFiling.url,
    });
  }
  if (s.paidLeave && n >= s.paidLeave.minEmployees) {
    items.push({
      title: s.paidLeave.title,
      category: "payment",
      jurisdiction: "state",
      state: x.state,
      authority: s.paidLeave.agency,
      description:
        paidLeaveFiling?.description ??
        (x.state === "OR"
          ? "Report Paid Leave on Form OQ, not a separate return. The state-plan rate is 1% up to $184,500 per employee per employer in 2026 and $192,300 in 2027; workers pay 60% and employers averaging 25 or more pay 40%. Determine average size from the previous calendar year’s monthly in-state and out-of-state employee counts, excluding temporary replacements for eligible employees on Paid Leave; use OED’s assigned treatment if newly established. Small employers still withhold and remit the employee share; they owe the employer share if they received an assistance grant within the last two years. An approved equivalent plan changes state-plan contributions; confirm its effective quarter. File quarterly in Frances Online; make timely payments through Revenue Online and late payments through Frances Online. Do not wait for the employee to claim benefits before remitting."
          : x.state === "WA"
            ? "Submit one quarterly report for Paid Leave and WA Cares; pay each premium separately. In 2027, Paid Leave is 1.20% of wages excluding tips up to $192,300; employers classified under 50 employees need not pay the employer share. WA Cares is generally 0.58% of gross wages. Confirm legal holidays with the filing agency; calendar dates adjust weekends only."
            : s.paidLeave.description),
      ...(x.state === "CA"
        ? {
            frequency: "ongoing" as const,
            deadline: "Deposit on the EDD schedule assigned from federal timing and California withholding",
          }
        : x.state === "OR" || x.state === "MN" || x.state === "WA"
          ? { rrule: quarterRRule, deadline: BUSINESS_DAY_DEADLINE }
          : paidLeaveFiling?.timing === "month"
            ? { rrule: `${QUARTERLY_MONTHS};BYMONTHDAY=-1` }
            : paidLeaveFiling?.timing === "day30"
              ? { rrule: `${QUARTERLY_MONTHS};BYMONTHDAY=30` }
              : paidLeaveFiling?.timing === "ongoing"
                ? { frequency: "ongoing" as const }
                : paidLeaveFiling?.timing === "end"
                  ? { rrule: "FREQ=YEARLY;BYMONTH=3,6,9,12;BYMONTHDAY=-1" }
                  : { rrule: QUARTER_END }),
      cost: VARIES("Contributions are a share of payroll at the program's rate."),
      reason: `${s.name} has a mandatory paid leave/disability program; ${reason}`,
      url:
        paidLeaveFiling?.url ??
        (x.state === "CA"
          ? [
              "https://edd.ca.gov/en/payroll_taxes/timely_payroll_tax_deposits",
              "https://edd.ca.gov/en/payroll_taxes/tax-rated-employers",
            ]
          : x.state === "OR"
            ? [
                "https://www.oregon.gov/employ/businesses/pages/current-tax-rate.aspx",
                "https://paidleave.oregon.gov/employers/",
                "https://paidleave.oregon.gov/employers/what-employers-need-to-do.html",
                "https://paidleave.oregon.gov/employers-overview/",
                "https://www.oregonlegislature.gov/bills_laws/ors/ors657B.html?ID=18350",
              ]
            : x.state === "WA"
              ? [
                  "https://paidleave.wa.gov/reporting/",
                  "https://paidleave.wa.gov/updates/",
                  "https://wacaresfund.wa.gov/employers",
                ]
              : s.links.laborPosters),
    });
  }
  return items;
}

export const caNonresidentWithholding: Rule = {
  id: "state.ca-nonresident-withholding",
  description: "Potential California withholding on nonresident nonwage payments",
  inputs: ["state", "multistate", "largestContractorPaymentUsd"],
  when: (p) =>
    p.largestContractorPaymentUsd > 1500 &&
    (p.state === "CA" || p.presence.some((x) => x.state === "CA" && (x.hasProperty || x.employeeCount > 0))),
  items: () => ({
    title: "Check withholding on covered California payments to nonresidents",
    category: "payment",
    jurisdiction: "state",
    state: "CA",
    authority: "California Franchise Tax Board",
    description:
      "California generally requires 7% withholding on covered nonwage California-source payments to a nonresident payee once calendar-year payments exceed $1,500. Verify residency, where the services were performed and any exemption, reduction or waiver. This is separate from EDD contractor reporting.",
    kind: "prompt",
    verificationLevel: "page_only",
    frequency: "ongoing",
    reason: "Contractor amount alone does not establish California withholding",
    formId: "592",
    url: [
      "https://www.ftb.ca.gov/pay/withholding/withholding-on-nonresidents.html",
      "https://www.ftb.ca.gov/forms/misc/1017.html",
    ],
  }),
};
