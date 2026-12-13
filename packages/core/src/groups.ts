import type { CONDITION_GROUPS } from "./enums";
import { hasEmployees, isCorpLike, isUnincorporated, sellsGoods, taxedAsCorporation } from "./entity";
import { californiaHomeFood } from "./rules/california-permits";
import { californiaFixedFood } from "./rules/california-fixed-food";
import { californiaRetailWithoutNaics } from "./rules/california-worksite";
import type { ResolvedProfile } from "./types";

export type ConditionGroup = (typeof CONDITION_GROUPS)[number];

/**
 * What each named condition means. An item says `{ "group": "employees" }` instead of repeating the test, and a test
 * that needs more than a comparison of profile fields (whether a profile is a fixed food business) is written once here rather than keyed on the ids of the items it concerns.
 */
export const GROUPS: Readonly<Record<ConditionGroup, (p: ResolvedProfile) => boolean>> = {
  employees: (p) => hasEmployees(p),
  sells_goods: (p) => sellsGoods(p),
  corporation: (p) => isCorpLike(p) || taxedAsCorporation(p),
  unincorporated: (p) => isUnincorporated(p),
  trade_name: (p) => p.usesTradeName,
  california_fixed_food: (p) => californiaFixedFood(p),
  california_home_food: (p) => Boolean(californiaHomeFood(p)),
  california_retail_without_naics: (p) => californiaRetailWithoutNaics(p),
};
