import { evaluationDate } from "../changes";
import { DUTY_ITEMS } from "../data/duties";
import { draftSchedule } from "../rrule";
import type { ResolvedProfile, Rule } from "../types";
import { extras } from "./local";

const PREFIX = "or.payroll-audit-";
const CONFIRMED = {
  w2: "or-2026-w2-filer",
  nec: "or-2026-1099-nec-filer",
  other: "or-2026-other-iwire-filer",
  reconciliation: "or-2026-or-wr-filer",
} as const;
const marked = (p: ResolvedProfile, flag: string) => p.activities?.includes(flag) === true;
const hasStaff = (p: ResolvedProfile) => p.presence.some((x) => x.state === "OR" && x.employeeCount > 0);
const account = (p: ResolvedProfile) =>
  hasStaff(p) || marked(p, "or-withholding-account") || marked(p, CONFIRMED.reconciliation);
const w2 = (p: ResolvedProfile) => hasStaff(p) || marked(p, CONFIRMED.w2);
const nec = (p: ResolvedProfile) =>
  marked(p, CONFIRMED.nec) || (p.state === "OR" && p.largestContractorPaymentUsd >= 2000);
const other = (p: ResolvedProfile) => marked(p, CONFIRMED.other) || marked(p, "or-other-iwire-filer");
const final = (p: ResolvedProfile) => account(p) || marked(p, "or-payroll-ceased");

function matches(p: ResolvedProfile, key: string): boolean {
  switch (key) {
    case "deposits":
      return hasStaff(p);
    case "w2":
      return w2(p);
    case "nec":
      return nec(p);
    case "other":
      return other(p);
    case "format":
      return w2(p) || nec(p) || other(p);
    case "reconciliation":
      return account(p);
    case "final":
      return final(p);
    default:
      return false;
  }
}

function dueFor(p: ResolvedProfile, key: string) {
  if (!Object.hasOwn(CONFIRMED, key)) {
    return {};
  }
  const flag = CONFIRMED[key as keyof typeof CONFIRMED];
  const date = key === "other" ? "2027-03-31" : "2027-02-01";
  if (!marked(p, flag) || (evaluationDate() ?? "2027-01-02") > date) {
    return {};
  }
  return {
    kind: "obligation" as const,
    due: { type: "date" as const, date },
    deadline: key === "other" ? "March 31, 2027" : "February 1, 2027 (January 31 falls on Sunday)",
  };
}

export const oregonPayrollAudit: Rule = {
  id: "state.oregon-payroll-audit",
  description:
    "Oregon withholding deposits, year-end information reporting and account-closing reconciliation",
  inputs: ["state", "employeeCount", "multistate", "activities", "largestContractorPaymentUsd"],
  when: (p) =>
    (evaluationDate() ?? "2027-01-02") >= "2027-01-01" &&
    (account(p) || w2(p) || nec(p) || other(p) || final(p)),
  items: (p) =>
    (DUTY_ITEMS.OR ?? [])
      .filter((it) => it.id.startsWith(PREFIX) && matches(p, it.id.slice(PREFIX.length)))
      .map((it) => ({
        key: it.id,
        title: it.title,
        category: it.category,
        jurisdiction: "state",
        state: "OR",
        authority: it.authority,
        description: it.description,
        ...draftSchedule(it),
        ...extras(it, undefined),
        ...dueFor(p, it.id.slice(PREFIX.length)),
        url: it.url,
        reason: "Oregon payroll, withholding or confirmed Oregon information-return activity",
      })),
};
