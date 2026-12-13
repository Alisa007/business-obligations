import { normalizeCounty } from "../data";
import type { ResolvedProfile } from "../types";

/** A known Alameda municipality resolves the named city, not an address or secondary worksite. */
export function isIncorporatedAlamedaCity(p: ResolvedProfile): boolean {
  return p.state === "CA" && normalizeCounty(p.county) === "alameda" && p.place.incorporated === true;
}

const isLACityLabor = (id: string): boolean =>
  id === "los-angeles.city-fair-work-week" || id === "los-angeles.city-fair-chance-hiring";
const isLACountyLabor = (id: string): boolean =>
  id === "los-angeles-ca.unincorporated-minimum-wage" ||
  id === "los-angeles-ca.unincorporated-hotel-worker-protections";

/** New checks use explicit keys so their IDs do not shift as other checklist items appear. */
export const stableWorksiteItemKey = (id: string): string | undefined =>
  isLACityLabor(id) || isLACountyLabor(id) || id === "sf.public-health-emergency-leave" ? id : undefined;

/** A retailer in California that gave no NAICS code. */
export const californiaRetailWithoutNaics = (p: ResolvedProfile): boolean =>
  p.state === "CA" && !p.naics && p.industry === "retail";
