import type { Presence, ResolvedProfile } from "../types";
export const isOregonLodgingAuditDuty = (id: string) =>
  id === "or.transient-lodging-return-237" || id.startsWith("or.lodging-audit-");
export const hasExplicitOregonLodgingRole = (p: ResolvedProfile) =>
  p.activities?.some((a) =>
    ["or-transient-lodging-intermediary", "or-transient-lodging-collector"].includes(a),
  ) === true;
export function addExplicitOregonLodgingPresence(states: Presence[], p: ResolvedProfile): Presence[] {
  if (hasExplicitOregonLodgingRole(p) && !states.some((x) => x.state === "OR")) {
    return [...states, { state: "OR", home: false, hasProperty: false, employeeCount: 0 }];
  }
  return states;
}
