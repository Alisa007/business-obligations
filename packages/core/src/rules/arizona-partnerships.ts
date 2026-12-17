import type { ResolvedProfile } from "../types";

export const azPartnershipForms = "https://azsos.gov/business/partnerships/partnership-forms";
export const azPartnershipAuthority = "Arizona Secretary of State";
export const azPartnershipFiling = (code: string, p: ResolvedProfile) =>
  code === "AZ" && (p.entityType === "lp" || p.entityType === "llp");
