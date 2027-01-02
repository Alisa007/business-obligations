import type { Presence, ResolvedProfile } from "../types";
const roles = new Set([
  "or-state-contract-large-provider",
  "or-state-contract-small-provider",
  "or-state-contract-owner",
  "or-state-contract-change",
  "or-tax-certificate-applicant",
  "or-tax-bonus-depreciation",
  "or-tax-qsbs-gain",
  "or-qjctc-applicant",
]);
export const explicitlyOregonTax = (p: ResolvedProfile) => p.activities?.some((a) => roles.has(a)) ?? false;
export const isOregonTaxAuditDuty = (id: string) =>
  id === "or.or-state-contract-tax-certificate" || id.startsWith("or.tax-audit-");
// The explicit Oregon taxpayer/vendor roles may apply without an Oregon workplace.
// No other Oregon obligations are implied by synthetic presence.
export function addExplicitOregonTaxPresence(states: Presence[], p: ResolvedProfile): Presence[] {
  if (explicitlyOregonTax(p) && !states.some((x) => x.state === "OR")) {
    return [...states, { state: "OR", home: false, hasProperty: false, employeeCount: 0 }];
  }
  return states;
}
