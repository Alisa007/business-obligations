import { normalizeCounty } from "../names";
import type { ItemDraft, ResolvedProfile, Rule } from "../types";

function check(
  key: string,
  title: string,
  description: string,
  authority: string,
  url: string,
  category: ItemDraft["category"] = "filing",
): ItemDraft {
  return {
    key,
    title,
    description,
    authority,
    category,
    url: [url],
    jurisdiction: "state",
    state: "OR",
    frequency: "ongoing",
    kind: "prompt",
    verificationLevel: "page_only",
    reason: "Check the location and activity",
  };
}

export const oregonStateChecks: Rule = {
  id: "or.state-compliance-checks",
  description: "Oregon obligations with separate registration and applicability thresholds",
  inputs: [
    "state",
    "county",
    "entityType",
    "llcTaxClassification",
    "usesTradeName",
    "employeeCount",
    "multistate",
    "largestContractorPaymentUsd",
    "hasQualifiedRetirementPlan",
  ],
  when: (p) =>
    p.state === "OR" || p.presence.some((place) => place.state === "OR" && place.employeeCount > 0),
  items: (p: ResolvedProfile) => {
    const items: ItemDraft[] = [];
    const employees = p.presence.find((place) => place.state === "OR")?.employeeCount ?? 0;
    if (p.state === "OR") {
      items.push(
        check(
          "or-cat",
          "Check Oregon Corporate Activity Tax",
          "All entity types may be covered. Register within 30 days after reaching $750,000 of Oregon commercial activity. File and pay if Oregon taxable commercial activity exceeds $1 million, generally by the 15th day of the fourth month after tax-year end. Do not use worldwide revenue as the tax base.",
          "Oregon Department of Revenue",
          "https://www.oregon.gov/dor/programs/businesses/pages/corporate-activity-tax.aspx",
          "filing",
        ),
      );
    }
    if (p.state === "OR" && p.usesTradeName) {
      items.push(
        check(
          "or-dba-renew",
          "Renew your Oregon assumed business name",
          "If you registered an assumed business name, renew it for $50 every two years on its own original filing anniversary, not the entity formation anniversary.",
          "Oregon Secretary of State, Corporation Division",
          "https://sos.oregon.gov/business/Pages/obr-annual-report-renewal.aspx",
          "filing",
        ),
      );
    }
    if (p.state === "OR" && p.entityType === "nonprofit") {
      items.push(
        check(
          "or-charity-annual",
          "Check the Oregon DOJ charity annual report",
          "If registered as a charity with Oregon DOJ, file CT-12 (or the applicable CT-12F/CT-12S) within four months and 15 days after fiscal year end. Request any extension by the original deadline. This is separate from the Secretary of State entity renewal.",
          "Oregon Department of Justice, Charitable Activities",
          "https://www.doj.state.or.us/charitable-activities/annual-reporting-for-charities/file-your-annual-report/",
          "filing",
        ),
      );
    }
    if (p.state === "OR" && employees === 0 && p.largestContractorPaymentUsd > 0) {
      items.push(
        check(
          "or-contractor-report",
          "Check Oregon reporting for independent contractors",
          "Even without W-2 staff, report a qualifying individual contractor who must submit Form W-9 and is expected to work more than 20 days this calendar year. Generally report within 20 days of engagement or reengagement; bulk electronic transmissions follow a separate schedule.",
          "Oregon Child Support Program",
          "https://www.doj.state.or.us/child-support/for-employers/report-new-hires/",
          "filing",
        ),
      );
    }
    if (employees > 0 && p.hasQualifiedRetirementPlan) {
      items.push(
        check(
          "or-saves-cert",
          "Certify your OregonSaves exemption",
          "If your business offers a qualifying retirement plan, certify the exemption by the OregonSaves registration deadline. No payroll deductions for OregonSaves are due for an exempt employer.",
          "OregonSaves (Oregon State Treasury)",
          "https://www.oregonsaves.com/employers/compliance",
          "registration",
        ),
      );
    }
    if (employees > 0) {
      items.push(
        check(
          "or-statewide-transit",
          "Check Oregon Statewide Transit Tax withholding",
          "Generally withhold 0.1% from Oregon residents’ wages and nonresident wages for work in Oregon. Quarterly filers use Forms OQ and 132. This employee tax is not TriMet or Lane employer payroll tax and does not apply to self-employment income.",
          "Oregon Department of Revenue",
          "https://www.oregon.gov/dor/programs/businesses/pages/statewide-transit-tax.aspx",
          "filing",
        ),
      );
    }
    if (
      p.state === "OR" &&
      ["clackamas", "multnomah", "washington"].includes(normalizeCounty(p.county)) &&
      (p.taxTreatment === "sole_prop" || p.taxTreatment === "partnership")
    ) {
      items.push(
        check(
          "or-trimet-se",
          "Check annual TriMet self-employment tax",
          "Review Form OR-TM if net self-employment earnings from business or services in or delivered to the TriMet district exceed $400. Check the actual district boundary and apportion mixed activity. This is separate from payroll withholding.",
          "Oregon Department of Revenue",
          "https://www.oregon.gov/dor/programs/businesses/pages/self-employment.aspx",
          "filing",
        ),
      );
    }
    return items;
  },
};

export function oregonForeignReport(p: ResolvedProfile): ItemDraft {
  return {
    title: "Check the Oregon annual report for your foreign entity",
    reason: "Verify the Oregon registration anniversary",
    description:
      "Renew on the anniversary of your Oregon registration, not your formation date elsewhere. Confirm the date in the Oregon Business Registry.",
    category: "filing" as const,
    jurisdiction: "state" as const,
    state: "OR",
    authority: "Oregon Secretary of State, Corporation Division",
    frequency: "ongoing" as const,
    cost: {
      basis: "flat" as const,
      amount: p.entityType === "nonprofit" ? 50 : 275,
      currency: "USD" as const,
    },
    url: [
      "https://sos.oregon.gov/business/Pages/obr-annual-report-renewal.aspx",
      "https://sos.oregon.gov/business/Documents/business-registry-forms/br-fee-schedule.pdf",
    ],
    kind: "prompt",
    verificationLevel: "page_only",
  };
}

export const oregonNonprofitFee = {
  description: "Fee: $50. Required to keep the entity in good standing.",
  cost: { basis: "flat", amount: 50, currency: "USD" },
} as const;
