import { findCity, normalizeCity, normalizeCounty } from "../data";
import type { ResolvedProfile } from "../types";

// Los Angeles County lists these 88 municipalities: https://lacounty.gov/newsroom/public-information/la-county-cities/
const incorporatedLACities = [
  "agoura hills",
  "alhambra",
  "arcadia",
  "artesia",
  "avalon",
  "azusa",
  "baldwin park",
  "bell",
  "bellflower",
  "bell gardens",
  "beverly hills",
  "bradbury",
  "burbank",
  "calabasas",
  "carson",
  "cerritos",
  "claremont",
  "commerce",
  "compton",
  "covina",
  "cudahy",
  "culver city",
  "diamond bar",
  "downey",
  "duarte",
  "el monte",
  "el segundo",
  "gardena",
  "glendale",
  "glendora",
  "hawaiian gardens",
  "hawthorne",
  "hermosa beach",
  "hidden hills",
  "huntington park",
  "industry",
  "inglewood",
  "irwindale",
  "la canada flintridge",
  "la habra heights",
  "lakewood",
  "la mirada",
  "lancaster",
  "la puente",
  "la verne",
  "lawndale",
  "lomita",
  "long beach",
  "los angeles",
  "lynwood",
  "malibu",
  "manhattan beach",
  "maywood",
  "monrovia",
  "montebello",
  "monterey park",
  "norwalk",
  "palmdale",
  "palos verdes estates",
  "paramount",
  "pasadena",
  "pico rivera",
  "pomona",
  "rancho palos verdes",
  "redondo beach",
  "rolling hills",
  "rolling hills estates",
  "rosemead",
  "san dimas",
  "san fernando",
  "san gabriel",
  "san marino",
  "santa clarita",
  "santa fe springs",
  "santa monica",
  "sierra madre",
  "signal hill",
  "south el monte",
  "south gate",
  "south pasadena",
  "temple city",
  "torrance",
  "vernon",
  "walnut",
  "west covina",
  "west hollywood",
  "westlake village",
  "whittier",
];

// County's list of 14 incorporated municipalities: https://www.acgov.org/about/cities.htm
const incorporatedAlamedaCities = [
  "alameda",
  "albany",
  "berkeley",
  "dublin",
  "emeryville",
  "fremont",
  "hayward",
  "livermore",
  "newark",
  "oakland",
  "piedmont",
  "pleasanton",
  "san leandro",
  "union city",
];

/** A known Alameda municipality resolves the named city, not an address or secondary worksite. */
export function isIncorporatedAlamedaCity(p: ResolvedProfile): boolean {
  const city = findCity(p.state, p.city, p.county)?.city ?? p.city;
  const name = normalizeCity(city).replace(/^city of /, "");
  return (
    p.state === "CA" && normalizeCounty(p.county) === "alameda" && incorporatedAlamedaCities.includes(name)
  );
}

const hasUnincorporatedLAWorksite = (p: ResolvedProfile): boolean =>
  p.activities?.includes("unincorporated-la-county-worksite") === true;

/** A mailing city can differ from the actual worksite. The remaining candidates are only prompts. */
function possiblyUnincorporated(p: ResolvedProfile, canonicalCity: string, county: string): boolean {
  const name = normalizeCity(canonicalCity.normalize("NFD").replace(/\p{M}/gu, "")).replace(/^city of /, "");
  if (county === "Los Angeles") {
    return hasUnincorporatedLAWorksite(p) || !incorporatedLACities.includes(name);
  }
  return (
    p.activities?.includes("unincorporated-alameda-site") === true ||
    !incorporatedAlamedaCities.includes(name)
  );
}

const isLACityLabor = (id: string): boolean =>
  id === "los-angeles.city-fair-work-week" || id === "los-angeles.city-fair-chance-hiring";
const isLACountyLabor = (id: string): boolean =>
  id === "los-angeles-ca.unincorporated-minimum-wage" ||
  id === "los-angeles-ca.unincorporated-hotel-worker-protections";

/** New checks use explicit keys so their IDs do not shift as other checklist items appear. */
export const stableWorksiteItemKey = (id: string): string | undefined =>
  isLACityLabor(id) || isLACountyLabor(id) || id === "sf.public-health-emergency-leave" ? id : undefined;

export const californiaRetailWithoutNaics = (id: string, p: ResolvedProfile): boolean =>
  p.state === "CA" && id === "los-angeles.city-fair-work-week" && !p.naics && p.industry === "retail";

export function worksiteScopeMatches(id: string, p: ResolvedProfile): boolean {
  if (p.state !== "CA") {
    return true;
  }
  if (isLACityLabor(id)) {
    return !hasUnincorporatedLAWorksite(p);
  }
  const alamedaZoning = id === "alameda.local-zoning";
  const laUnincorporatedEmployer = isLACountyLabor(id);
  if (!alamedaZoning && !laUnincorporatedEmployer) {
    return true;
  }
  const county = alamedaZoning ? "Alameda" : "Los Angeles";
  if (normalizeCounty(p.county) !== normalizeCounty(county)) {
    return false;
  }
  return possiblyUnincorporated(p, findCity(p.state, p.city, county)?.city ?? p.city, county);
}
