import { evaluationDate } from "../changes";
import { DUTY_ITEMS } from "../data/duties";
import { isPhysical, sellsGoods } from "../entity";
import type { ItemDraft, Presence, ResolvedProfile, Rule } from "../types";
import { extras } from "./local";

const prefix = "nv.tax-audit-";
export const isNevadaTaxCheck = (id: string): boolean => id.startsWith(prefix);

const has = (p: ResolvedProfile, role: string): boolean => p.activities?.includes(role) === true;

// A seller's total state sales alone do not confirm either taxable retail sales or direct sales.
// Property-only presence could be third-party fulfilment inventory. Do not infer a permit
// for an explicitly marketplace-only seller until its actual physical presence is established.
export function nevadaSalesPathway(p: ResolvedProfile, x: Presence): boolean {
  return (
    x.home ||
    x.employeeCount > 0 ||
    (!has(p, "nv-registered-marketplace-only") && (x.hasProperty || has(p, "nv-direct-retail-sales")))
  );
}

export const nevadaTaxChecks: Rule = {
  id: "nv.tax-checks",
  description: "Nevada Department of Taxation filing, payroll, use tax and marketplace eligibility checks",
  inputs: [
    "state",
    "multistate",
    "activities",
    "employeeCount",
    "annualRevenue",
    "entityType",
    "hasTaxExemptStatus",
    "naics",
    "sellsTaxableGoods",
    "industry",
  ],
  when: (p) =>
    p.presence.some((x) => x.state === "NV" && (isPhysical(x) || (x.salesUsd ?? 0) > 0)) ||
    [
      "nv-commerce-tax-filer",
      "nv-mbt-account",
      "nv-commerce-tax-credit-claimant",
      "nv-registered-marketplace-only",
      "nv-direct-retail-sales",
      "nv-use-tax-account",
    ].some((role) => has(p, role)),
  items: (p) => {
    const nv = p.presence.find((x) => x.state === "NV");
    const physical = !!nv && isPhysical(nv);
    const market = (nv?.salesUsd ?? 0) > 0;
    const commerceFiler = has(p, "nv-commerce-tax-filer");
    const mbtAccount = has(p, "nv-mbt-account");
    const credit = has(p, "nv-commerce-tax-credit-claimant");
    const useAccount = has(p, "nv-use-tax-account");
    const remoteRetail = has(p, "nv-direct-retail-sales") || has(p, "nv-registered-marketplace-only");
    const employees = (nv?.employeeCount ?? 0) > 0;
    const payroll = employees || mbtAccount;
    const commerce =
      commerceFiler || ((physical || market) && !(p.entityType === "nonprofit" && p.hasTaxExemptStatus));
    const potentialCommerce = commerceFiler || (commerce && p.annualRevenue > 4_000_000);
    const relevant = new Set<string>();
    if (
      (physical || market || commerceFiler || payroll || credit || useAccount || remoteRetail) &&
      (evaluationDate() ?? "2027-01-02") >= "2026-12-07"
    ) {
      relevant.add("electronic");
    }
    if (commerce) {
      relevant.add("commerce-return");
    }
    if (potentialCommerce) {
      relevant.add("commerce-classification");
      relevant.add("commerce-extension");
    }
    if (credit || (potentialCommerce && payroll)) {
      relevant.add("commerce-credit");
    }
    if (payroll) {
      relevant.add("mbt-return");
      relevant.add("mbt-health-deductions");
      if (p.naics?.startsWith("52") || p.naics?.startsWith("21") || mbtAccount) {
        relevant.add("mbt-special-class");
      }
    }
    if (nv?.home || nv?.hasProperty || useAccount) {
      relevant.add("consumer-use");
    }
    if (remoteRetail || market || (physical && sellsGoods(p))) {
      relevant.add("marketplace");
    }
    return (DUTY_ITEMS.NV ?? [])
      .filter((row) => isNevadaTaxCheck(row.id) && relevant.has(row.id.slice(prefix.length)))
      .map((row): ItemDraft => {
        // Exact Commerce Tax dates require affirmative Nevada-specific filer status; annualRevenue is not sourced receipts.
        const confirmedCommerce = row.id === `${prefix}commerce-return` && commerceFiler;
        return {
          key: row.id.slice(prefix.length),
          title: row.title,
          description: row.description,
          category: row.category,
          jurisdiction: "state",
          state: "NV",
          authority: row.authority,
          url: row.url ? [...row.url] : undefined,
          reason: "Check the Nevada tax activity and account status",
          ...extras(row, undefined),
          ...(confirmedCommerce
            ? {
                kind: "obligation",
                verificationLevel: "requirement",
                rrule: "FREQ=YEARLY;BYMONTH=8;BYMONTHDAY=14;X-WEEKEND=NEXT-MONDAY",
              }
            : { kind: "prompt", verificationLevel: "requirement", frequency: "ongoing" }),
        };
      });
  },
};
