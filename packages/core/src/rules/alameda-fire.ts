import { findCity, normalizeCity, normalizeCounty } from "../data";
import type { ResolvedProfile } from "../types";

// https://fire.acgov.org/fire-prevention/ (five Alameda County contract cities,
// or most unincorporated Alameda County outside the Fairview Fire Protection District).
const separateCityAuthorities = [
  "alameda",
  "albany",
  "berkeley",
  "fremont",
  "hayward",
  "livermore",
  "oakland",
  "piedmont",
  "pleasanton",
];

/** The Alameda County fire code administration seed applies where the county, not a city or district, administers it. */
export function alamedaFireAuthority(p: ResolvedProfile): boolean {
  if (p.state !== "CA" || normalizeCounty(p.county) !== "alameda") {
    return false;
  }
  const name = normalizeCity(findCity("CA", p.city, "Alameda")?.city ?? p.city);
  if (name === "fairview") {
    return false;
  }
  // A confirmed unincorporated physical address can use an incorporated mailing city.
  // Unknown addresses still emit only a conditional jurisdiction check.
  return (
    p.activities?.includes("unincorporated-alameda-site") === true || !separateCityAuthorities.includes(name)
  );
}
