import type { Catalog } from "../../i18n";
import { stringsOf } from "../messages";
import labels from "./labels.json";
import enCaliforniaFarmMarkets from "../en/messages/california-farm-markets.json";
import enCaliforniaDre from "../en/messages/california-dre.json";
import enCaliforniaGarment from "../en/messages/california-garment.json";
import enCaliforniaNotary from "../en/messages/california-notary.json";
import enCaliforniaSecondhand from "../en/messages/california-secondhand.json";
import enCaliforniaBodyArt from "../en/messages/california-body-art.json";
import enCaliforniaSalon from "../en/messages/california-salon.json";
import enCaliforniaAutoRepair from "../en/messages/california-auto-repair.json";
import enCaliforniaEmployment from "../en/messages/california-employment.json";
import enCaliforniaFoothillEvents from "../en/messages/california-foothill-events.json";
import enCaliforniaInlandEvents from "../en/messages/california-inland-events.json";
import enCaliforniaFoodAndVending from "../en/messages/california-food-and-vending.json";
import enCaliforniaLicensing from "../en/messages/california-licensing.json";
import enCaliforniaPremisesAndRentals from "../en/messages/california-premises-and-rentals.json";
import enCaliforniaWeightsAndMeasures from "../en/messages/california-weights-and-measures.json";
import enCommon from "../en/messages/common.json";
import enOregonRoutes from "../en/messages/oregon-business-routes.json";
import oregonRoutes from "./messages/oregon-business-routes.json";
import oregonLocalPermitsAndLodging from "./messages/oregon-local-permits-and-lodging.json";
import enOregonLocalPermitsAndLodging from "../en/messages/oregon-local-permits-and-lodging.json";
import enOregonLane from "../en/messages/oregon-lane.json";
import oregonLane from "./messages/oregon-lane.json";
import enOregonStatewideChecks from "../en/messages/oregon-statewide-checks.json";
import oregonStatewideChecks from "./messages/oregon-statewide-checks.json";
import enOregonBusinessPathways from "../en/messages/oregon-business-pathways.json";
import oregonBusinessPathways from "./messages/oregon-business-pathways.json";
import enLocal from "../en/messages/local.json";
import enLodging from "../en/messages/lodging.json";
import enLouisianaMontana from "../en/messages/louisiana-montana.json";
import californiaFarmMarkets from "./messages/california-farm-markets.json";
import californiaDre from "./messages/california-dre.json";
import californiaGarment from "./messages/california-garment.json";
import californiaNotary from "./messages/california-notary.json";
import californiaSecondhand from "./messages/california-secondhand.json";
import californiaBodyArt from "./messages/california-body-art.json";
import californiaSalon from "./messages/california-salon.json";
import californiaAutoRepair from "./messages/california-auto-repair.json";
import californiaEmployment from "./messages/california-employment.json";
import californiaFoothillEvents from "./messages/california-foothill-events.json";
import californiaInlandEvents from "./messages/california-inland-events.json";
import californiaFoodAndVending from "./messages/california-food-and-vending.json";
import californiaLicensing from "./messages/california-licensing.json";
import californiaPremisesAndRentals from "./messages/california-premises-and-rentals.json";
import enCaliforniaLocalPermitAudit from "../en/messages/california-local-permit-audit.json";
import californiaLocalPermitAudit from "./messages/california-local-permit-audit.json";
import californiaWeightsAndMeasures from "./messages/california-weights-and-measures.json";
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
    "By the date assigned by the Arizona Corporation Commission":
      "A más tardar en la fecha asignada por la Comisión de Corporaciones de Arizona",
    "For covered Long Beach hotel workers, the hourly minimum is $26.50 from July 1, 2026, $28 from July 1, 2027, and $29.50 from July 1, 2028. Check coverage at hotels with at least 100 guest rooms or suites, including certain contractors. The city-venue rule is separate.":
      "Para el personal hotelero cubierto de Long Beach, el mínimo por hora es $26.50 desde el 1 de julio de 2026, $28 desde el 1 de julio de 2027 y $29.50 desde el 1 de julio de 2028. Verifique la cobertura de hoteles con al menos 100 habitaciones o suites, incluidos ciertos contratistas. La norma de recintos municipales es distinta.",
    "The covered concessionaire wage is $26.50 per hour from July 1, 2026. Notify each covered worker in writing of rate changes and update payroll by July 1. Check the concession contract for Long Beach Airport, the Convention Center or the Temporary Amphitheater; nearby work alone is not covered.":
      "El salario por hora para concesionarios cubiertos es de $26.50 desde el 1 de julio de 2026. Notifique por escrito a cada trabajador cubierto los cambios de tarifa y ajuste la nómina para el 1 de julio. Consulte el contrato de concesión del aeropuerto de Long Beach, el centro de convenciones o el anfiteatro temporal; trabajar cerca no basta.",
    "Check Long Beach hotel sick pay": "Verifique el pago de licencia por enfermedad hotelera en Long Beach",
    "For covered hotels with at least 100 guest rooms or suites, accrue five-twelfths of a paid sick day per full month, usable as earned. Pay unused local sick time at year end. Check state protections and any express collective-bargaining waiver.":
      "En hoteles cubiertos con al menos 100 habitaciones o suites, acumule 5/12 de un día de licencia pagada por cada mes completo, utilizable al acumularse. Pague al cierre del año el saldo local no utilizado. Consulte las protecciones estatales y cualquier exención expresa del convenio colectivo.",
    "Distribute Long Beach hotel service charges":
      "Distribuya los cargos por servicio hotelero en Long Beach",
    "Covered hotels with at least 100 guest rooms or suites must distribute service charges to the workers who provided the service in the next payroll. Do not pay these charges to supervisors or managers, retain them or credit them against minimum wages. Voluntary tips are separate.":
      "Los hoteles cubiertos con al menos 100 habitaciones o suites deben distribuir los cargos por servicio al personal que lo prestó en la siguiente nómina. No los pague a supervisores o gerentes, no los retenga ni los use para compensar el salario mínimo. Las propinas voluntarias son distintas.",
    "Check Oakland paid sick leave": "Verifique la licencia pagada por enfermedad en Oakland",
    "Employees working at least two hours in Oakland in a week accrue one hour of paid sick leave per 30 hours worked. Apply Measure FF and any more protective state rule.":
      "Los empleados que trabajan al menos dos horas semanales en Oakland acumulan una hora de licencia pagada por enfermedad por cada 30 trabajadas. Aplique la Medida FF y cualquier norma estatal más protectora.",
    "Distribute Oakland hospitality service charges":
      "Distribuya los cargos por servicio de hostelería en Oakland",
    "If a covered hospitality employer collects service charges, pay them to the employees who provided the service.":
      "Si un empleador de hostelería cubierto cobra cargos por servicio, páguelos a los empleados que prestaron el servicio.",
    "Check Emeryville paid sick leave": "Verifique la licencia pagada por enfermedad en Emeryville",
    "For employees working at least two hours in Emeryville in a week, the city lists 48 annual hours for businesses with 55 or fewer employees in the city and 72 for 56 or more. Apply more protective state rules where required.":
      "Para empleados que trabajan al menos dos horas semanales en Emeryville, la ciudad indica 48 horas anuales si la empresa tiene hasta 55 empleados en la ciudad y 72 si tiene 56 o más. Aplique normas estatales más protectoras cuando corresponda.",
    "Distribute Emeryville hospitality service charges":
      "Distribuya los cargos por servicio de hostelería en Emeryville",
    "If a covered hospitality employer collects service charges, pay the full amount to the workers who provided the service.":
      "Si un empleador cubierto de hostelería cobra cargos por servicio, pague el importe íntegro al personal que prestó el servicio.",
    "Distribute Santa Monica service charges": "Distribuya los cargos por servicio en Santa Mónica",
    "If your business collects covered service charges, pay the workers who provided the service by the next payroll. Distribute cash charges by close of business that day; check separate rules for benefit surcharges.":
      "Si su empresa cobra cargos por servicio cubiertos, páguelos al personal que prestó el servicio a más tardar en la siguiente nómina. Distribuya los cargos cobrados en efectivo al cierre de ese día; consulte las reglas especiales sobre recargos para prestaciones.",
    "Check West Hollywood employee leave": "Verifique la licencia laboral en West Hollywood",
    "For covered city work, full-time employees receive at least 96 paid hours annually for illness, vacation or personal needs and 80 additional unpaid sick hours after paid leave is exhausted. Check part-time accrual and approved waivers.":
      "Para trabajo cubierto en la ciudad, el personal de tiempo completo recibe como mínimo 96 horas pagadas al año por enfermedad, vacaciones o necesidades personales y 80 horas adicionales sin goce de sueldo por enfermedad al agotar el saldo pagado. Consulte la acumulación de tiempo parcial y las exenciones aprobadas.",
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
      [enCaliforniaLocalPermitAudit, californiaLocalPermitAudit],
      [enOregonRoutes, oregonRoutes],
      [enOregonLocalPermitsAndLodging, oregonLocalPermitsAndLodging],
      [enOregonLane, oregonLane],
      [enOregonStatewideChecks, oregonStatewideChecks],
      [enOregonBusinessPathways, oregonBusinessPathways],
      [enLodging, lodging],
      [enLouisianaMontana, louisianaMontana],
      [enCaliforniaLicensing, californiaLicensing],
      [enCaliforniaFoodAndVending, californiaFoodAndVending],
      [enCaliforniaFoothillEvents, californiaFoothillEvents],
      [enCaliforniaInlandEvents, californiaInlandEvents],
      [enCaliforniaPremisesAndRentals, californiaPremisesAndRentals],
      [enCaliforniaWeightsAndMeasures, californiaWeightsAndMeasures],
      [enCaliforniaAutoRepair, californiaAutoRepair],
      [enCaliforniaSalon, californiaSalon],
      [enCaliforniaBodyArt, californiaBodyArt],
      [enCaliforniaFarmMarkets, californiaFarmMarkets],
      [enCaliforniaDre, californiaDre],
      [enCaliforniaGarment, californiaGarment],
      [enCaliforniaNotary, californiaNotary],
      [enCaliforniaSecondhand, californiaSecondhand],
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
