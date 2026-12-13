import type { BusinessProfile, Presence, ResolvedProfile } from "./types";

/** Entities that register with the state (as opposed to sole proprietorships and general partnerships). */
export const isSeparateEntity = (p: ResolvedProfile): boolean =>
  p.entityType !== "sole_proprietorship" && p.entityType !== "partnership";

/** Entities that follow the state's LLC reporting rules (LLC, PLLC, LP, LLP). */
export const isLlcLike = (p: ResolvedProfile): boolean =>
  p.entityType === "llc" || p.entityType === "pllc" || p.entityType === "lp" || p.entityType === "llp";

/** Entities that follow the state's corporate reporting rules. */
export const isCorpLike = (p: ResolvedProfile): boolean => isSeparateEntity(p) && !isLlcLike(p);

export const isProfessionalEntity = (p: Pick<BusinessProfile, "entityType">): boolean =>
  p.entityType === "pllc" || p.entityType === "pc" || p.entityType === "llp";

export const isLlcSubtype = (p: ResolvedProfile): boolean =>
  p.entityType === "llc" || p.entityType === "pllc";

export const isUnincorporated = (p: ResolvedProfile): boolean =>
  p.taxTreatment === "sole_prop" || p.taxTreatment === "partnership";

/** The business has at least one employee (counted in the state when given a state's presence, else overall). */
export const hasEmployees = (p: Pick<ResolvedProfile, "employeeCount">): boolean => p.employeeCount > 0;

/** The business has employees in this state. */
export const hasStaff = (x: Presence): boolean => x.employeeCount > 0;

/** The business operates physically in this state: its home state, employees or property there. */
export const isPhysical = (x: Presence): boolean => x.home || hasStaff(x) || x.hasProperty;

/** The business sells goods: said so, or is a retailer or restaurant. */
export const sellsGoods = (p: ResolvedProfile): boolean =>
  p.sellsTaxableGoods || p.industry === "retail" || p.industry === "restaurant";

/** A sole proprietorship, whatever it elects: an LLC that is taxed as one is `isUnincorporated`, not this. */
export const isSoleProprietorship = (p: Pick<ResolvedProfile, "entityType">): boolean =>
  p.entityType === "sole_proprietorship";

/** A nonprofit organization (it may still need to apply for tax-exempt status: see `hasTaxExemptStatus`). */
export const isNonprofit = (p: Pick<ResolvedProfile, "entityType">): boolean => p.entityType === "nonprofit";

/** Taxed as a C corporation (a C corporation, or a corporation-like entity that did not elect S status). */
export const isCCorp = (p: Pick<ResolvedProfile, "taxTreatment">): boolean => p.taxTreatment === "c_corp";

/** Pays corporate-level filings: taxed as a C or an S corporation. */
export const taxedAsCorporation = (p: Pick<ResolvedProfile, "taxTreatment">): boolean =>
  p.taxTreatment === "c_corp" || p.taxTreatment === "s_corp";
