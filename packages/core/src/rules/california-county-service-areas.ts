import { findCity, normalizeCity, normalizeCounty } from "../data";
import type { ResolvedProfile } from "../types";

// Orange County fire authorities by city: https://ocsheriff.gov/AHJ-by-city
const ocfaCities = new Set([
  "aliso viejo",
  "buena park",
  "cypress",
  "dana point",
  "garden grove",
  "irvine",
  "la palma",
  "laguna hills",
  "laguna niguel",
  "laguna woods",
  "lake forest",
  "los alamitos",
  "mission viejo",
  "rancho santa margarita",
  "san clemente",
  "san juan capistrano",
  "santa ana",
  "seal beach",
  "stanton",
  "tustin",
  "villa park",
  "westminster",
  "yorba linda",
]);
// Remaining incorporated cities: https://ocgov.com/about-county/info-oc/oc-links/orange-county-links/orange-county-cities
const nonOcfaCities = new Set([
  "anaheim",
  "brea",
  "costa mesa",
  "fountain valley",
  "fullerton",
  "huntington beach",
  "la habra",
  "laguna beach",
  "newport beach",
  "orange",
  "placentia",
]);

// County model ordinance with individual adopting cities. San Mateo's own rules are a separate city item.
const foodwareCities = new Set([
  "atherton",
  "belmont",
  "brisbane",
  "burlingame",
  "colma",
  "daly city",
  "foster city",
  "half moon bay",
  "hillsborough",
  "millbrae",
  "pacifica",
  "redwood city",
  "san bruno",
  "san carlos",
  "south san francisco",
]);
// County lists these communities separately from cities; an activity can specify other unincorporated addresses.
const sanMateoCountyPlaces = new Set([
  "broadmoor",
  "el granada",
  "emerald lake hills",
  "highlands baywood park",
  "ladera",
  "la honda",
  "loma mar",
  "montara",
  "moss beach",
  "north fair oaks",
  "pescadero",
  "san gregorio",
  "west menlo park",
]);

// County of Marin's 2025 annual financial report lists these eleven incorporated municipalities.
const marinMunicipalities = new Set([
  "belvedere",
  "corte madera",
  "fairfax",
  "larkspur",
  "mill valley",
  "novato",
  "ross",
  "san anselmo",
  "san rafael",
  "sausalito",
  "tiburon",
]);

/** Some county programs require a more precise service-area check. */
export function matchesCaliforniaCountyServiceArea(id: string, p: ResolvedProfile): boolean {
  if (p.state !== "CA") {
    return true;
  }
  if (
    id === "marin-ca.unincorporated-residential-rent-registry" ||
    id === "marin-ca.unincorporated-multifamily-rental-health-permit"
  ) {
    const city = normalizeCity(findCity(p.state, p.city, p.county)?.city ?? p.city).replace(
      /^(?:town|city) of /,
      "",
    );
    return p.inUnincorporatedArea === true || !marinMunicipalities.has(city);
  }
  // Berkeley Environmental Health handles its own temporary food facilities.
  if (id === "alameda-ca.event-food-vendor-230") {
    const city = normalizeCity(findCity(p.state, p.city, p.county)?.city ?? p.city).replace(
      /^(?:town|city) of /,
      "",
    );
    return p.inUnincorporatedArea === true || city !== "berkeley";
  }
  const orangeLand = id === "orange.local-zoning" || id === "orange.local-building";
  const orangeFire = id === "orange.local-fire";
  const sanMateoFoodware = id === "san-mateo-ca.foodware-aware-jurisdictions";
  if (!orangeLand && !orangeFire && !sanMateoFoodware) {
    return true;
  }
  const county = sanMateoFoodware ? "San Mateo" : "Orange";
  if (normalizeCounty(p.county) !== normalizeCounty(county)) {
    return false;
  }
  const city = normalizeCity(findCity(p.state, p.city, p.county)?.city ?? p.city)
    .replace(/^(?:town|city) of /, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const unincorporated =
    p.activities?.includes(
      sanMateoFoodware ? "unincorporated-san-mateo-county-site" : "unincorporated-orange-county-site",
    ) === true;
  if (sanMateoFoodware) {
    return unincorporated || foodwareCities.has(city) || sanMateoCountyPlaces.has(city);
  }
  // For an unresolved postal place keep an address-check prompt, not an asserted city requirement.
  return (
    unincorporated ||
    (orangeFire ? !nonOcfaCities.has(city) : !ocfaCities.has(city) && !nonOcfaCities.has(city))
  );
}
