import type { Catalog } from "../../i18n";
import { stringsOf } from "../messages";
import labels from "./labels.json";
import enCaliforniaEmployment from "../en/messages/california-employment.json";
import enCaliforniaFoodAndVending from "../en/messages/california-food-and-vending.json";
import enCaliforniaLicensing from "../en/messages/california-licensing.json";
import enCaliforniaPremisesAndRentals from "../en/messages/california-premises-and-rentals.json";
import enCommon from "../en/messages/common.json";
import enLocal from "../en/messages/local.json";
import enLodging from "../en/messages/lodging.json";
import enLouisianaMontana from "../en/messages/louisiana-montana.json";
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
import { withCountyKinds } from "./patterns-kinds";

// The engine's DISCLAIMER, spelled out so that this module does not import the engine.
const ENGLISH_DISCLAIMER =
  "General compliance information, not legal, tax or accounting advice, and no attorney-client relationship is created. Requirements depend on facts this library cannot see and change often; data is compiled from public sources and may be incomplete or out of date (see each item's provenance and the result's dataVersion). Confirm requirements with the cited authority or a qualified professional before relying on them.";

const ordinaryPatterns = [
  ...localPatterns,
  ...patterns,
  ...statePatterns,
  ...rulePatterns,
  ...authorityPatterns,
];

/**
 * Spanish catalog: labels (`labels.json`), the Spanish messages (`messages/*.json`, by id, paired with the English in
 * `../en/messages`) and the templates for generated text. Import it from `business-obligations/locales/es` and
 * pass it to `localize` or `localizePlan`.
 */
export const es: Catalog = {
  ...labels,
  strings: {
    [ENGLISH_DISCLAIMER]: labels.disclaimer,
    "Annual licenses expire April 30.": "Las licencias anuales vencen el 30 de abril.",
    "The schedule lists a 50% annual late fee.":
      "La tabla indica un recargo del 50 % por renovar la licencia anual fuera de plazo.",
    "Full service: $773 new license; $654 renewal. Other risk classes have separate fees.":
      "Servicio completo: licencia nueva de $773; renovación de $654. Las demás clases de riesgo tienen tarifas distintas.",
    "See the county's nonprofit fee schedule.":
      "Consulte la tabla de tarifas del condado para organizaciones sin fines de lucro.",
    "Standard year-round for-profit license. See the county schedule for separate fees and other rates.":
      "Licencia normal para negocios con fines de lucro que operan todo el año. Consulte la tabla del condado para ver cargos separados y otras tarifas.",
    "The 2026 schedule lists a $20 weekly late application fee.":
      "La tabla de 2026 indica un recargo de $20 por semana por presentar la solicitud después del plazo.",
    "The 2026 schedule lists $100 per month after the two-week grace period.":
      "La tabla de 2026 indica un recargo de $100 por mes después del período de gracia de dos semanas.",
    "Apply the renewal late fees in the county’s applicable schedule.":
      "Consulte los recargos por renovación tardía en la tabla correspondiente del condado.",
    "The 2026 schedule lists $5 per calendar day after expiration.":
      "La tabla de 2026 indica un recargo de $5 por día natural después del vencimiento.",
    "The linked food fee chart doubles the local fee for late renewal; state and education charges are not doubled.":
      "La tabla de tarifas enlazada duplica el cargo local por renovación tardía, pero no los cargos estatales ni los de educación.",
    "20% of the local base after April 30 through May 31, then an additional 10% per month.":
      "20% de la tarifa local base después del 30 de abril y hasta el 31 de mayo, más un 10% por cada mes posterior.",
    "The county lists $10 per day for late renewals received after April 30.":
      "El condado indica un recargo de $10 por día para las renovaciones recibidas después del 30 de abril.",
    "The 2026 schedule lists a cumulative $100 per week from the first Monday in May.":
      "La tabla de 2026 indica un recargo acumulativo de $100 por semana a partir del primer lunes de mayo.",
    ...stringsOf(
      [enCommon, common],
      [enLocal, local],
      [enLodging, lodging],
      [enLouisianaMontana, louisianaMontana],
      [enCaliforniaLicensing, californiaLicensing],
      [enCaliforniaFoodAndVending, californiaFoodAndVending],
      [enCaliforniaPremisesAndRentals, californiaPremisesAndRentals],
      [enCaliforniaEmployment, californiaEmployment],
    ),
    sole_prop: "empresa individual",
  },
  patterns: [
    ...ordinaryPatterns,
    ...withCountyKinds(ordinaryPatterns),
    // Last resort for "<text> (<qualifier>)": translates each part on its own.
    ["{1:w} ({2!})", "{1} ({2})"],
  ],
};
