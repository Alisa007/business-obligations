import type { CONDITION_GROUPS } from "./enums";
import { hasEmployees, isCorpLike, isUnincorporated, sellsGoods, taxedAsCorporation } from "./entity";
import { alamedaFireAuthority } from "./rules/alameda-fire";
import { californiaHomeFood, californiaIndependentFoodOffice } from "./rules/california-permits";
import { californiaFixedFood } from "./rules/california-fixed-food";
import {
  alamedaZoningScope,
  californiaRetailWithoutNaics,
  laCityScope,
  laCountyScope,
} from "./rules/california-worksite";
import type { ResolvedProfile } from "./types";

export type ConditionGroup = (typeof CONDITION_GROUPS)[number];

/**
 * What each named condition means. An item says `{ "group": "employees" }` instead of repeating the test, and a test
 * that needs more than a comparison of profile fields (a place's fire authority, whether a worksite may be outside
 * every city) is written once here rather than keyed on the ids of the items it concerns.
 */
export const GROUPS: Readonly<Record<ConditionGroup, (p: ResolvedProfile) => boolean>> = {
  employees: (p) => hasEmployees(p),
  sells_goods: (p) => sellsGoods(p),
  corporation: (p) => isCorpLike(p) || taxedAsCorporation(p),
  unincorporated: (p) => isUnincorporated(p),
  trade_name: (p) => p.usesTradeName,
  alameda_fire_authority: (p) => alamedaFireAuthority(p),
  california_fixed_food: (p) => californiaFixedFood(p),
  california_independent_food_office: (p) => Boolean(californiaIndependentFoodOffice(p)),
  california_home_food: (p) => Boolean(californiaHomeFood(p)),
  california_la_city_scope: (p) => laCityScope(p),
  california_la_county_scope: (p) => laCountyScope(p),
  california_alameda_zoning_scope: (p) => alamedaZoningScope(p),
  california_retail_without_naics: (p) => californiaRetailWithoutNaics(p),
};
