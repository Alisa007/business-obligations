import type { OBLIGATION_TYPES, VERIFICATION_LEVELS } from "./enums";
import type { LocalItem } from "./data/types";

type ObligationType = (typeof OBLIGATION_TYPES)[number];
export type CoverageStatus = (typeof VERIFICATION_LEVELS)[number] | "not_required" | "not_researched";

/** Strongest first. */
const STRENGTH = ["requirement", "page_only", "listing", "search_excerpt", "link_only"] as const;

/**
 * What is known about each obligation type in one city or county entry: the strongest level of its items,
 * `not_required` where the entry says so, and `not_researched` otherwise, so a missing item is never read as
 * "nothing needed". Derived from the items, so it cannot drift from them.
 */
export function localCoverage(
  entry: { items: LocalItem[]; notRequired?: ObligationType[] },
  types: readonly ObligationType[],
): Partial<Record<ObligationType, CoverageStatus>> {
  return Object.fromEntries(
    types.map((type) => {
      const levels = entry.items
        .filter((it) => it.obligationType === type)
        .map((it) => it.verificationLevel ?? "requirement");
      const best = STRENGTH.find((level) => levels.includes(level));
      return [type, best ?? (entry.notRequired?.includes(type) ? "not_required" : "not_researched")];
    }),
  );
}
