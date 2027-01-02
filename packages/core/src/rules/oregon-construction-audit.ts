import type { Presence, ResolvedProfile } from "../types";
const roles = new Set([
  "or-construction-labor-contractor",
  "or-construction-labor-contractor-direct-payroll",
  "or-construction-labor-contractor-sponsor",
  "or-construction-labor-user",
  "or-construction-direct-contractor",
  "or-construction-project-owner",
  "or-construction-first-tier-subcontractor",
]);
export const hasOregonConstructionRole = (p: ResolvedProfile) =>
  p.activities?.some((a) => roles.has(a)) === true;
export const isOregonConstructionAuditDuty = (id: string) =>
  id === "or.construction-labor-licensing" || id.startsWith("or.construction-audit-");
export function addOregonConstructionPresence(states: Presence[], p: ResolvedProfile): Presence[] {
  if (hasOregonConstructionRole(p) && !states.some((x) => x.state === "OR")) {
    return [...states, { state: "OR", home: false, hasProperty: false, employeeCount: 0 }];
  }
  return states;
}
