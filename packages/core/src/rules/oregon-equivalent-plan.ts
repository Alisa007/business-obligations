import { DUTY_ITEMS } from "../data/duties";
import { draftSchedule } from "../rrule";
import type { Rule } from "../types";
import { applicable, extras } from "./local";
export const isOregonEquivalentPlan = (id: string) => id.startsWith("or.equivalent-plan-");
// These Oregon-specific activities are explicit plan statuses, not an inference from headcount,
// property or sales. Former and out-of-state employers may still have final duties.
export const oregonEquivalentPlan: Rule = {
  id: "state.oregon-equivalent-plan",
  description: "Oregon approved Paid Leave equivalent plan applicant/operator requirements",
  inputs: ["activities"],
  when: (p) =>
    p.activities?.some((a) =>
      [
        "or-equivalent-leave-plan-applicant",
        "or-equivalent-leave-plan-approved",
        "or-equivalent-leave-plan-ended",
      ].includes(a),
    ) ?? false,
  items: (p) =>
    applicable(
      (DUTY_ITEMS.OR ?? []).filter((it) => isOregonEquivalentPlan(it.id)),
      p,
    ).map((it) => ({
      key: it.id,
      title: it.title,
      category: it.category,
      jurisdiction: "state",
      state: "OR",
      authority: it.authority,
      description: it.description,
      ...draftSchedule(it),
      url: it.url ? [...it.url] : undefined,
      ...extras(it, undefined),
      reason: "Check the location and activity",
    })),
};
