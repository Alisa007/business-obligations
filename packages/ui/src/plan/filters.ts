import type { ComplianceItem } from "business-obligations";

/** Lists run from the most local level to the widest: the city, then the county, the state and federal rules. */
export const JURISDICTIONS = ["city", "county", "state", "federal"] as const;

export interface ObligationFilters {
  /** A level, `"all"`, or `""` for nothing chosen yet, which shows the first level the list has. */
  jurisdiction: string;
  query: string;
}

export const NO_OBLIGATION_FILTERS: ObligationFilters = {
  jurisdiction: "",
  query: "",
};

/**
 * The filters with the level made definite: when none is chosen, the first level that has items (the most local one),
 * or all of them when the items have no level to choose from.
 */
export function withLevel(
  everything: readonly ComplianceItem[],
  filters: ObligationFilters,
): ObligationFilters {
  if (filters.jurisdiction !== "") {
    return filters;
  }
  const first = JURISDICTIONS.find((level) => everything.some((item) => item.jurisdiction === level));
  return { ...filters, jurisdiction: first ?? "all" };
}

/** Whether anything narrows the list. */
export const hasActiveFilters = (filters: ObligationFilters) =>
  filters.jurisdiction !== "" || filters.query.trim() !== "";

/** Lower case without accents, so that "licencia" finds "Licencia" and "licéncia". */
const fold = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function itemMatches(item: ComplianceItem, filters: ObligationFilters) {
  const query = fold(filters.query.trim());
  return (
    (filters.jurisdiction === "all" || item.jurisdiction === filters.jurisdiction) &&
    (!query || fold(`${item.title} ${item.authority} ${item.description} ${item.reason}`).includes(query))
  );
}

export function filterObligations(items: ComplianceItem[], filters: ObligationFilters): ComplianceItem[] {
  return items.filter((item) => itemMatches(item, filters));
}
