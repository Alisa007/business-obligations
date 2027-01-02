import { evaluationDate } from "../changes";
import type { ItemDraft, ResolvedProfile, Rule } from "../types";

const checks = {
  classification: {
    title: "Check Nevada UI worker classification",
    description:
      "For Nevada unemployment insurance, paid services are generally covered unless an employer proves all three ABC criteria to the Division: the worker is free from direction and control in contract and fact; performs services outside the usual business course OR outside every place of business of the enterprise; and customarily operates an independently established trade, profession or business of the same nature. A written contractor agreement alone is not enough. Statutory exclusions remain separate.",
    url: ["https://detr.nv.gov/Page/UI_Tax", "https://www.leg.state.nv.us/NRS/NRS-612.html#NRS612Sec085"],
  },
  "e-file": {
    title: "Check the Nevada UI electronic report waiver",
    description:
      "NAC 612.035 requires electronic Contribution and Wage Reports. A waiver may be approved for lack of facilities, severe economic hardship or other good cause. The codified rule allows at most one year, but DETR’s current guidance and 2020 waiver form say not less than 24 months. Do not assume the longer period: submit the agency form before the relevant quarter ends (its instructions request receipt at least 30 days before the original report deadline), obtain the approved period in writing and verify renewal before it expires. No retroactive waiver. This is the Employment Security Division, not the Department of Taxation.",
    url: [
      "https://www.leg.state.nv.us/NAC/NAC-612.html#NAC612Sec035",
      "https://www.leg.state.nv.us/Register/2018Register/R054-18AP.pdf",
      "https://detr.nv.gov/Page/NUI_View_Quarterly_Reporting_Info",
      "https://detr.nv.gov/content/media/E_FILE_WAIVER_and_Instructions_Final_02_06_2020.pdf",
    ],
  },
  "e-payment": {
    title: "Check Nevada UI mandatory electronic payments",
    description:
      "Pay Nevada UI contributions electronically using ACH credit or debit when the amount due is $10,000 or more. This threshold also applies to the combined contributions paid by an authorized reporting agent for multiple employers; do not apply it separately to each client. Electronic payments must arrive by the due date. A report-filing waiver does not waive this separate statutory payment requirement.",
    url: [
      "https://detr.nv.gov/Page/UI_Tax",
      "https://detr.nv.gov/Page/NUI_View_Quarterly_Reporting_Info",
      "https://www.leg.state.nv.us/NRS/NRS-353.html#NRS353Sec1467",
    ],
  },
  cep: {
    title: "Check the Nevada Career Enhancement Program contribution",
    description:
      "In addition to ordinary Nevada UI contributions, pay a separate Career Enhancement Program (CEP) tax of 0.05% on taxable wages, unless your assigned UI rate is 5.4% or you reimburse benefits in lieu of contributions. Do not include CEP on Form 940 as a creditable state unemployment contribution. Use the rate actually assigned in ESS, not a statewide average; new employers generally retain 2.95% for 14–17 quarters before experience rating.",
    url: [
      "https://www.leg.state.nv.us/NRS/NRS-612.html#NRS612Sec606",
      "https://detr.nv.gov/Page/NUI_View_Quarterly_Reporting_Info",
      "https://detr.nv.gov/Page/UI_Information_for_Employers",
    ],
  },
  "open-account": {
    title: "File Nevada UI zero-payroll reports while the account is open",
    description:
      "Even with no current workers or wages, a registered active Nevada UI employer must submit the quarterly Contribution and Wage Report until the Division closes or suspends its account. Four consecutive no-payroll reports trigger automatic suspension, according to DETR. Immediately notify the Division through ESS if the business closes or no employees remain; report and pay any final covered payroll. Do not presume that a zero headcount has closed an account.",
    url: [
      "https://detr.nv.gov/Page/NUI_View_Quarterly_Reporting_Info",
      "https://www.leg.state.nv.us/NAC/NAC-612.html#NAC612Sec030",
    ],
  },
  localization: {
    title: "Check Nevada unemployment wage localization for multistate workers",
    description:
      "Report all of a worker’s wages to Nevada if all work is here or work elsewhere is merely incidental or temporary. For nonlocalized services performed partly in Nevada, use Nevada when the worker’s base of operations is here, or if there is no base, the place of direction and control is here; if neither is in any state where part of the service is performed, use Nevada residence when applicable. Do not split one worker’s wages automatically by each work state. An approved interstate coverage election can alter the result.",
    url: [
      "https://www.leg.state.nv.us/NRS/NRS-612.html#NRS612Sec070",
      "https://www.leg.state.nv.us/NRS/NRS-612.html#NRS612Sec080",
      "https://detr.nv.gov/Page/NUI_View_Quarterly_Reporting_Info",
    ],
  },
  corrections: {
    title: "Correct Nevada UI reports and request adjustments or refunds",
    description:
      "Correct an erroneous prior quarterly report in ESS. Apply for a contribution, forfeit or interest adjustment within three years from the original due date; under the statute an adjustment on wages used in an eligible benefit claim requires that the determination was entirely the Division’s fault or mistake. DETR guidance also cautions about refunds tied to such wages. Overpayments are credited to the account; the agency says credits do not expire. Request a refund in ESS, including on inactive accounts; refunds bear no interest.",
    url: [
      "https://www.leg.state.nv.us/NRS/NRS-612.html#NRS612Sec655",
      "https://detr.nv.gov/Page/NUI_View_Quarterly_Reporting_Info",
    ],
  },
} as const;

type Check = keyof typeof checks;
const has = (p: ResolvedProfile, role: string): boolean => p.activities?.includes(role) === true;
const account = (p: ResolvedProfile): boolean => has(p, "nv-ui-account-open");
const nvWorkers = (p: ResolvedProfile): number =>
  p.presence.find((x) => x.state === "NV")?.employeeCount ?? 0;

export const nevadaUiChecks: Rule = {
  id: "nv.ui-checks",
  description: "Nevada unemployment reporting, payments, and account-specific obligations",
  inputs: ["state", "employeeCount", "multistate", "activities", "largestContractorPaymentUsd"],
  when: (p) =>
    nvWorkers(p) > 0 ||
    account(p) ||
    (p.state === "NV" && p.largestContractorPaymentUsd > 0) ||
    [
      "nv-ui-reporting-agent",
      "nv-ui-multistate-workers",
      "nv-ui-contractor-payer",
      "nv-ui-report-correction",
    ].some((role) => has(p, role)),
  items: (p) => {
    const n = nvWorkers(p);
    const isAccount = account(p);
    const employer = n > 0 || isAccount;
    const agent = has(p, "nv-ui-reporting-agent");
    const rows: Check[] = [];
    if (
      employer ||
      has(p, "nv-ui-contractor-payer") ||
      (p.state === "NV" && p.largestContractorPaymentUsd > 0)
    ) {
      rows.push("classification");
    }
    if (employer || agent) {
      rows.push("e-file", "e-payment");
    }
    if (employer) {
      rows.push("cep");
    }
    if (isAccount && n === 0) {
      rows.push("open-account");
    }
    if (
      (employer && p.presence.filter((x) => x.home || x.employeeCount > 0 || x.hasProperty).length > 1) ||
      has(p, "nv-ui-multistate-workers")
    ) {
      rows.push("localization");
    }
    if (employer || agent || has(p, "nv-ui-report-correction")) {
      rows.push("corrections");
    }
    return rows.map((key): ItemDraft => {
      const row = checks[key];
      const rate2027 = key === "cep" && (evaluationDate() ?? "2027-01-02") >= "2027-01-01";
      const rateNote =
        "For 2027, the adopted reserve-ratio schedule uses the revised class boundaries effective January 1, 2027; for example the 0.25% class begins at 16.35% and the 5.4% class is below -9.25%. Use the actual assigned rate.";
      const url = [
        ...row.url,
        ...(rate2027 ? ["https://www.leg.state.nv.us/Register/2026Register/R177-26AP.pdf"] : []),
      ];
      return {
        key,
        title: row.title,
        description: row.description + (rate2027 ? ` ${rateNote}` : ""),
        category: key === "cep" || key === "e-payment" ? "payment" : "filing",
        jurisdiction: "state",
        state: "NV",
        authority: "Nevada DETR Employment Security Division",
        reason: "Check the Nevada unemployment account and covered employment",
        url,
        provenance: { confidence: "checked", checkedOn: "2027-01-02", sources: url },
        ...(key === "open-account"
          ? {
              kind: "obligation",
              verificationLevel: "requirement",
              rrule: "FREQ=YEARLY;BYMONTH=1,4,7,10;BYMONTHDAY=-1;X-WEEKEND=NEXT-MONDAY",
            }
          : { kind: "prompt", verificationLevel: "requirement", frequency: "ongoing" }),
      };
    });
  },
};
