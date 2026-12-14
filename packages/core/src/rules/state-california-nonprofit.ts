import { isNonprofit, isPhysical } from "../entity";
import type { ItemDraft, Rule } from "../types";

const registry = "https://oag.ca.gov/charities/";
const ftb = "https://www.ftb.ca.gov/file/business/types/charities-nonprofits/";
const renew = registry + "renewals";
const authorities = [
  "California Attorney General",
  "California Franchise Tax Board",
  "California Department of Tax and Fee Administration",
  "County assessor",
] as const;

type Check = [
  key: string,
  title: string,
  description: string,
  url: string,
  authority: 0 | 1 | 2 | 3,
  once?: true,
];
const registration: Check[] = [
  [
    "ct1",
    "Check California charity registration (CT-1)",
    "Covered charities register within 30 days of receiving their first charitable assets, not of incorporation.",
    registry + "initial-reg",
    0,
    true,
  ],
  [
    "exempt",
    "Confirm California tax exemption (3500 or 3500A)",
    "Confirm state exemption separately. Use 3500A with an eligible IRS letter; otherwise check Form 3500.",
    ftb + "help-with-charities-nonprofits.html",
    1,
    true,
  ],
];
const annual: Check[] = [
  [
    "rrf1",
    "Check annual California charity renewal (RRF-1)",
    "Covered registrants file four months and 15 days after year-end unless extended. Attach 990, 990-EZ or 990-PF without Schedule B; eligible 990-N filers attach CT-TR-1 instead.",
    renew,
    0,
  ],
  [
    "ftb199",
    "Check California exempt-organization return (199 or 199N)",
    "Covered exempt organizations generally use 199N if gross receipts are normally $50,000 or less; otherwise use 199. Check FTB’s age-based test and exceptions.",
    ftb + "annual-and-filing-requirements.html",
    1,
  ],
  [
    "ftb109",
    "Check California unrelated business return (Form 109)",
    "Covered exempt organizations generally file from $1,000 in gross unrelated business income.",
    "https://www.ftb.ca.gov/forms/2025/2025-199-booklet.html",
    1,
  ],
  [
    "audit",
    "Check California charity audit requirements",
    "Check the independent audit at $2 million in gross annual revenue, excluding qualifying government grants and contracts.",
    renew,
    0,
  ],
  [
    "fundraiser",
    "Check California commercial fundraiser contracts",
    "If hiring a commercial fundraiser, verify California registration and use a written contract. The fundraiser files the notice.",
    registry + "pf/cf",
    0,
  ],
  [
    "sales",
    "Check California nonprofit sales tax",
    "Check permits for merchandise sales; income-tax exemption is not a blanket sales tax exemption. Gifts without goods in exchange are different.",
    "https://cdtfa.ca.gov/industry/nonprofit-organizations/",
    2,
  ],
  [
    "property",
    "Check California welfare property tax exemption",
    "Check qualifying uses and BOE clearance. File the claim with the county assessor, generally by February 15.",
    "https://boe.ca.gov/proptaxes/faqs/welfarevetsfaqs.htm",
    3,
  ],
];
const dissolution: Check = [
  "dissolution",
  "Check California charity dissolution clearance",
  "California public-benefit and religious corporations, and mutual-benefit corporations holding charitable assets, check the Attorney General’s waiver before dissolution. Check final RRF-1 requirements.",
  registry + "dissolution",
  0,
  true,
];

function prompt([key, title, description, url, authority, once]: Check): ItemDraft {
  return {
    key,
    title,
    description,
    url: [url],
    state: "CA",
    jurisdiction: "state",
    category: once ? "registration" : "filing",
    kind: "prompt",
    verificationLevel: "page_only",
    frequency: once ? "once" : "ongoing",
    authority: authorities[authority],
    reason: "California nonprofit; confirm coverage before filing",
    provenance: { confidence: "compiled", checkedOn: "2026-12-14", sources: [url] },
  };
}

export const californiaNonprofit: Rule = {
  id: "state.ca-nonprofit",
  description: "Conditional California nonprofit and charity requirements",
  inputs: ["entityType", "formationState", "state", "isFormed", "multistate", "dissolutionDate"],
  when: (p) =>
    isNonprofit(p) &&
    (p.formationState === "CA" || p.presence.some((x) => x.state === "CA" && isPhysical(x))),
  items: (p) => [
    ...registration.map(prompt),
    ...(p.isFormed ? annual.map(prompt) : []),
    ...(p.formationState === "CA" && p.dissolutionDate
      ? [{ ...prompt(dissolution), category: "filing" as const }]
      : []),
  ],
};
