import type { IndustryAuthorities, StateInfo } from "./types";
import { STATES } from "./states";
import professionData from "../../data/professions.json";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "./types";
import { resolveState } from "../changes";

export { STATES };
export const STATE_CODES = /* @__PURE__ */ Object.keys(STATES);

/** Lowercased, punctuation-free city name used for lookups ("St. Louis" and "Saint Louis" match). */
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

/** A lookup over city seeds: constant-time however many cities are seeded. */
export type CityLookup = (state: string, city: string, county?: string) => LocalJurisdiction | undefined;

/**
 * Builds a lookup over a list of city seeds, for city data you load yourself (for example a state shard
 * fetched on demand) instead of bundling it. Names and aliases are matched after normalization.
 */
export function indexCities(list: LocalJurisdiction[]): CityLookup {
  const index = new Map<string, LocalJurisdiction[]>();
  for (const j of list)
    for (const name of [j.city, ...(j.aliases ?? [])]) {
      const key = `${j.state}:${normalizeCity(name)}`;
      const entries = index.get(key) ?? [];
      if (!entries.includes(j)) entries.push(j);
      index.set(key, entries);
    }
  // When several seeded cities in one state share a name, the one whose `counties` include `county` wins.
  return (state, city, county) => {
    const entries = index.get(`${state}:${normalizeCity(city)}`);
    if (!entries) return undefined;
    if (entries.length === 1 || !county) return entries[0];
    const c = normalizeCity(county.replace(/\bcounty\b/i, ""));
    return entries.find((j) => j.counties?.some((x) => normalizeCity(x) === c)) ?? entries[0];
  };
}

/** Lowercased county name without "County", "Parish" or "Borough" ("St. Louis" and "Saint Louis" match). */
export const normalizeCounty = (s: string) =>
  normalizeCity(s.replace(/\b(county|parish|borough|city and borough of|municipality|census area)\b/gi, ""));

/** A lookup over county seeds. */
export type CountyLookup = (state: string, county: string) => CountyJurisdiction | undefined;

/** Builds a lookup over county seeds you load yourself instead of bundling them. */
export function indexCounties(list: CountyJurisdiction[]): CountyLookup {
  const index = new Map<string, CountyJurisdiction>();
  for (const j of list)
    for (const name of [j.county, ...(j.aliases ?? [])]) {
      const key = `${j.state}:${normalizeCounty(name)}`;
      if (!index.has(key)) index.set(key, j);
    }
  return (state, county) => index.get(`${state}:${normalizeCounty(county)}`);
}

const registry: {
  cities: Set<LocalJurisdiction>;
  counties: Set<CountyJurisdiction>;
  findCity?: CityLookup;
  findCounty?: CountyLookup;
} = { cities: /* @__PURE__ */ new Set(), counties: /* @__PURE__ */ new Set() };

/**
 * Makes city and county seeds available to the bundled local rules and to `findCity` and `findCounty`. The data
 * is not bundled with the engine: load the states you need from `business-obligations/local/CA` (and so on), or
 * all of them from `business-obligations/local`. Without it no city- or county-specific items are returned.
 * Registering the same data twice has no effect.
 */
export function registerLocalData(data: LocalData): void {
  for (const j of data.cities) registry.cities.add(j);
  for (const j of data.counties) registry.counties.add(j);
  registry.findCity = undefined;
  registry.findCounty = undefined;
}

/** The registered seed for a county, if there is one. */
export const findCounty: CountyLookup = (state, county) =>
  (registry.findCounty ??= indexCounties([...registry.counties]))(state, county);

/** The registered seed for a city, if there is one. */
export const findCity: CityLookup = (state, city, county) =>
  (registry.findCity ??= indexCities([...registry.cities]))(state, city, county);

export function stateInfo(code: string): StateInfo {
  const s = STATES[code];
  if (!s) throw new Error(`No state data for ${code}`);
  return resolveState(code, s);
}

export const industryAuthorities = (code: string): IndustryAuthorities => stateInfo(code).industry;

export interface BoardRef {
  name: string;
  url: string[];
}

const professions = professionData as unknown as { professions: Record<string, Record<string, BoardRef>> };

/** The state board for a licensed profession, or undefined for "other". */
export function professionBoard(profession: string, state: string): BoardRef | undefined {
  return professions.professions[profession]?.[state];
}
