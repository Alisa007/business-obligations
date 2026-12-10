import { normalizeCity } from "../data";
import type { ResolvedProfile } from "../types";
import { californiaHomeFood } from "./california-permits";

// These seeds replace broad retail listings; do not apply their fixed-site workflow to a mobile or home-only operation.
const fixedFoodIds = new Set([
  "butte-ca.fixed-food-permit",
  "glenn.local-food-health",
  "siskiyou-ca.fixed-food-permit",
  "tuolumne-ca.fixed-food-permit",
  "lake-ca.local-food-health",
  "nevada-ca.local-food-health",
  "shasta-ca.fixed-food-permit",
  "san-joaquin-ca.fixed-food-permit",
  "imperial-ca.fixed-food-permit",
  "inyo-ca.fixed-food-permit",
  "kern-ca.fixed-food-permit",
  "humboldt.local-food-health",
  "placer-ca.fixed-food-permit",
  "monterey.local-food-health",
  "napa.local-food-health",
  "yolo-ca.fixed-food-permit",
  "san-luis-obispo-ca.fixed-food-permit",
  "santa-barbara-ca.local-food-health",
  "stanislaus-ca.fixed-food-permit",
  "kings-ca.fixed-food-permit",
  "santa-clara-ca.fixed-food-permit",
  "san-bernardino.local-food-health",
  "sonoma.local-food-health",
  "marin.local-food-health",
  "mendocino-ca.fixed-food-permit",
  "yuba-ca.fixed-food-permit",
  "tulare-ca.fixed-food-permit",
  "merced-ca.fixed-food-permit",
  "solano-ca.fixed-food-permit",
  "alameda-ca.fixed-food-permit",
  "orange-ca.fixed-food-permit",
  "san-diego.local-food-health",
  "fresno-ca.local-food-health",
  "san-mateo-ca.fixed-food-permit",
  "contra-costa-ca.fixed-food-permit",
  "sacramento.local-food-health",
  "riverside.local-food-health",
  "santa-cruz-ca.fixed-food-permit",
  "ventura.local-food-health",
  "berkeley-ca.fixed-food-permit",
]);
const mobileFood = new Set([
  "mobile-food",
  "mobile-food-facility",
  "food-truck",
  "food-cart",
  "compact-mobile-food",
  "cmfo",
]);
const fixedFood = new Set(["fixed-food-facility", "retail-food-facility", "food-market", "restaurant"]);

export function isCaliforniaFixedFoodSeed(id: string): boolean {
  return fixedFoodIds.has(id);
}

export function matchesCaliforniaFixedFoodSeed(id: string, p: ResolvedProfile): boolean {
  if (p.state !== "CA" || !isCaliforniaFixedFoodSeed(id)) {
    return false;
  }
  if (id === "alameda-ca.fixed-food-permit" && normalizeCity(p.city) === "berkeley") {
    return false;
  }
  const tags = (p.activities ?? []).map((name) => name.toLowerCase().replace(/_/g, "-"));
  if (tags.some((name) => fixedFood.has(name))) {
    return true;
  }
  if (
    californiaHomeFood(p) ||
    tags.some((name) => mobileFood.has(name) || ["cottage-food", "mehko", "home-kitchen"].includes(name)) ||
    p.naics?.startsWith("722330")
  ) {
    return false;
  }
  return /^(445|722)/.test(p.naics ?? "") || p.industry === "restaurant" || p.foodService === true;
}
