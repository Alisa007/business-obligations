import type { Presence, ResolvedProfile } from "../types";
import { isPhysical } from "../entity";
import {
  addOregonConstructionPresence,
  hasOregonConstructionRole,
  isOregonConstructionAuditDuty,
} from "./oregon-construction-audit";
import {
  addExplicitOregonLodgingPresence,
  hasExplicitOregonLodgingRole,
  isOregonLodgingAuditDuty,
} from "./oregon-lodging-audit";
import { addExplicitOregonTaxPresence, explicitlyOregonTax, isOregonTaxAuditDuty } from "./oregon-tax-audit";

// Explicit Oregon roles may create presence without a workplace, but cannot imply another role.
export function addOregonDutyPresence(states: Presence[], p: ResolvedProfile): Presence[] {
  return addOregonConstructionPresence(
    addExplicitOregonLodgingPresence(addExplicitOregonTaxPresence(states, p), p),
    p,
  );
}

// Called only for Oregon duty rows. A remote employee or synthetic presence is not a facility or project.
export function oregonDutyFilter(id: string, x: Presence, p: ResolvedProfile): boolean {
  // Explicit payroll and equivalent-plan rows are emitted exactly once by their dedicated rules.
  if (id.startsWith("or.payroll-audit-") || id.startsWith("or.equivalent-plan-")) {
    return false;
  }
  if (isOregonConstructionAuditDuty(id)) {
    return x.home || x.hasProperty || hasOregonConstructionRole(p);
  }
  if (isOregonLodgingAuditDuty(id)) {
    return x.home || x.hasProperty || hasExplicitOregonLodgingRole(p);
  }
  if (!isPhysical(x)) {
    return explicitlyOregonTax(p) && isOregonTaxAuditDuty(id);
  }
  return true;
}
