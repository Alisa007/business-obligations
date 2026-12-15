import type { Catalog } from "../../i18n";
import { stringsOf } from "../messages";
import labels from "./labels.json";
import californiaEmployment from "./messages/california-employment.json";
import californiaFoodAndVending from "./messages/california-food-and-vending.json";
import californiaLicensing from "./messages/california-licensing.json";
import californiaPremisesAndRentals from "./messages/california-premises-and-rentals.json";
import common from "./messages/common.json";
import local from "./messages/local.json";
import lodging from "./messages/lodging.json";
import louisianaMontana from "./messages/louisiana-montana.json";
import { rulePatterns } from "./patterns-rules";
import { authorityPatterns } from "./patterns-authority";
import { patterns } from "./patterns";
import { localPatterns } from "./patterns-local";
import { statePatterns } from "./patterns-state";

// The engine's DISCLAIMER, spelled out so that this module does not import the engine.
const ENGLISH_DISCLAIMER =
  "General compliance information, not legal, tax or accounting advice, and no attorney-client relationship is created. Requirements depend on facts this library cannot see and change often; data is compiled from public sources and may be incomplete or out of date (see each item's provenance and the result's dataVersion). Confirm requirements with the cited authority or a qualified professional before relying on them.";

/**
 * Spanish catalog: labels (`labels.json`), the translated messages (`messages/*.json`, each an id with its English
 * text and the Spanish) and the templates for generated text. Import it from `business-obligations/locales/es` and
 * pass it to `localize` or `localizePlan`.
 */
export const es: Catalog = {
  ...labels,
  strings: {
    [ENGLISH_DISCLAIMER]: labels.disclaimer,
    ...stringsOf(
      "es",
      common,
      local,
      lodging,
      louisianaMontana,
      californiaLicensing,
      californiaFoodAndVending,
      californiaPremisesAndRentals,
      californiaEmployment,
    ),
    sole_prop: "empresa individual",
  },
  patterns: [
    ...localPatterns,
    ...patterns,
    ...statePatterns,
    ...rulePatterns,
    ...authorityPatterns,
    // Last resort for "<text> (<qualifier>)": translates each part on its own.
    ["{1:w} ({2!})", "{1} ({2})"],
  ],
};
