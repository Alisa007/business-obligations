/** Lower-cases a city name and drops the words that differ between sources ("City of", "Saint" and "St."). */
export const normalizeCity = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/\./g, "")
    .replace(/\bcity of\b/, "")
    .replace(/\bsaint\b/, "st")
    .replace(/\bfort\b/, "ft")
    .replace(/\bmount\b/, "mt")
    .replace(/\s+/g, " ")
    .trim();

/** The same for a county, also without "County", "Parish" and the other words a county can carry. */
export const normalizeCounty = (s: string) =>
  normalizeCity(s.replace(/\b(county|parish|borough|city and borough of|municipality|census area)\b/gi, ""));

const CONNECTICUT_COUNTIES = new Set([
  "Fairfield",
  "Hartford",
  "Litchfield",
  "Middlesex",
  "New Haven",
  "New London",
  "Tolland",
  "Windham",
]);
const ALASKA_CENSUS_AREAS = new Set(["Kusilvak", "Prince of Wales-Hyder", "Skagway-Hoonah-Angoon"]);
/** A name that already says what kind of place it is. */
const HAS_KIND = /\b(county|parish|borough|municipality|census area|region|regional)\b/i;

/**
 * User-facing name of a county or county equivalent, with its kind: "Travis County", "Caddo Parish" (Louisiana parishes
 * need no word in the data), "Juneau City and Borough", "Bethel Census Area", "City of Colonial Heights" (an independent
 * city, written "Colonial Heights (city)" in the data), "Capitol Region". Canonical lookup keys stay untouched.
 */
export function countyLabel(name: string, state: string): string {
  const n = name.trim();
  if (state === "DC") {
    return n;
  }
  const city = /^(.*?) \(city\)$/i.exec(n);
  if (city) {
    return / city$/i.test(city[1]!) ? city[1]! : `City of ${city[1]!}`;
  }
  const area = /^(.*?) \(CA\)$/.exec(n);
  if (area) {
    return `${area[1]!} Census Area`;
  }
  if (HAS_KIND.test(n)) {
    return n;
  }
  switch (state) {
    case "LA":
      return `${n} Parish`;
    case "AK":
      return ALASKA_CENSUS_AREAS.has(n) ? `${n} Census Area` : `${n} Borough`;
    case "CT":
      return CONNECTICUT_COUNTIES.has(n) ? `${n} County` : `${n} Planning Region`;
    default:
      return `${n} County`;
  }
}
