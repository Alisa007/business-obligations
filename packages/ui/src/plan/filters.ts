import type { ComplianceItem } from "business-obligations";

/** Lists run from the most local level to the widest: the city, then the county, the state and federal rules. */
export const JURISDICTIONS = ["city", "county", "state", "federal"] as const;

export interface ObligationFilters {
  jurisdiction: string;
  query: string;
  /** An item category (`license`, `filing`...), or "all" (also when left out). */
  category?: string;
  /** How often the item recurs (`annual`, `monthly`...), or "all" (also when left out). */
  frequency?: string;
  /** The issuing authority exactly as the data names it, or "all" (also when left out). */
  authority?: string;
}

export const NO_OBLIGATION_FILTERS: ObligationFilters = {
  jurisdiction: "all",
  query: "",
  category: "all",
  frequency: "all",
  authority: "all",
};

/**
 * The properties an item can be filtered on besides its text. Each one's choices are read from the items themselves
 * (see `facetOptions`), so a value that appears in the data later shows up as a choice without a change here.
 */
export const FACETS = [
  { key: "category", of: (item: ComplianceItem) => item.category },
  { key: "frequency", of: (item: ComplianceItem) => item.frequency },
  { key: "authority", of: (item: ComplianceItem) => item.authority },
] as const;
export type FacetKey = (typeof FACETS)[number]["key"];

/** Whether anything narrows the list. */
export const hasActiveFilters = (filters: ObligationFilters) =>
  filters.jurisdiction !== "all" ||
  filters.query.trim() !== "" ||
  FACETS.some(({ key }) => (filters[key] ?? "all") !== "all");

/**
 * The values of one property that the items have, with how many items each would leave if chosen on top of the other
 * filters (so a choice that would leave nothing is visible as such). The value now chosen is always listed, even
 * when no item has it any more, so it can be un-chosen.
 */
export function facetOptions(items: ComplianceItem[], filters: ObligationFilters, key: FacetKey) {
  const facet = FACETS.find((f) => f.key === key);
  if (!facet) {
    return [];
  }
  const counts = new Map<string, number>();
  for (const item of items) {
    counts.set(facet.of(item), 0);
  }
  const chosen = filters[key] ?? "all";
  if (chosen !== "all" && !counts.has(chosen)) {
    counts.set(chosen, 0);
  }
  for (const item of items) {
    if (itemMatches(item, { ...filters, [key]: "all" })) {
      const value = facet.of(item);
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
  }
  return [...counts].map(([value, count]) => ({ value, count }));
}

/** Lower case without accents, so that "licencia" finds "Licencia" and "licéncia". */
const fold = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function itemMatches(item: ComplianceItem, filters: ObligationFilters) {
  const query = fold(filters.query.trim());
  return (
    (filters.jurisdiction === "all" || item.jurisdiction === filters.jurisdiction) &&
    FACETS.every(({ key, of }) => (filters[key] ?? "all") === "all" || of(item) === filters[key]) &&
    (!query || fold(`${item.title} ${item.authority} ${item.description} ${item.reason}`).includes(query))
  );
}

export function filterObligations(items: ComplianceItem[], filters: ObligationFilters): ComplianceItem[] {
  return items.filter((item) => itemMatches(item, filters));
}
