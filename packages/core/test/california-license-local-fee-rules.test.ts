import { expect, it } from "vitest";
import { evaluate, localize, type BusinessProfile, type ComplianceItem } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Carmichael",
    "Sacramento",
    true,
    "Check Sacramento County’s general business license",
    "fee",
    "$262.60",
    "https://finance.saccounty.gov/us/en/tax/business-licensing/faqs.html",
    "Desde el 1 de julio de 2026, solicitar la licencia general cuesta $262.60. Renovarla cuesta $124.30 para negocios en casa o $252.48 para locales comerciales, incluido el cargo estatal.",
  ],
  [
    "Carmichael",
    "Sacramento",
    true,
    "Check Sacramento County’s general business license",
    "fee",
    "$124.30",
    "https://finance.saccounty.gov/us/en/tax/business-licensing/faqs.html",
    "Desde el 1 de julio de 2026, solicitar la licencia general cuesta $262.60. Renovarla cuesta $124.30 para negocios en casa o $252.48 para locales comerciales, incluido el cargo estatal.",
  ],
  [
    "Carmichael",
    "Sacramento",
    true,
    "Check Sacramento County’s general business license",
    "penalty",
    "more than 90 days",
    "https://finance.saccounty.gov/us/en/tax/business-licensing/faqs.html",
    "Renovar tarde cuesta $18. Si han pasado más de 90 días desde el vencimiento, el condado cierra la licencia y exige una nueva solicitud.",
  ],
  [
    "Lakewood",
    "Los Angeles",
    false,
    "Obtain a Lakewood business license or tax certificate",
    "fee",
    "$8 to amend",
    "https://www.lakewoodcity.org/files/assets/public/v/2/business/documents/business-licenses/sidewalkvendorpermitapp-fif-2026.pdf#page=8",
    "Ejemplos de tarifa base anual: $85 para servicios minoristas, $120 por profesional o $50 para negocios en casa. Sume $4 estatales para altas o renovaciones; la ciudad cobra $8 por modificar la licencia.",
  ],
  [
    "Lakewood",
    "Los Angeles",
    false,
    "Obtain a Lakewood business license or tax certificate",
    "penalty",
    "50% November 1",
    "https://www.lakewoodcity.org/files/assets/public/v/2/business/documents/business-licenses/sidewalkvendorpermitapp-fif-2026.pdf#page=8",
    "El recargo de renovación ordinaria es del 10% desde el 1 de agosto, 15% el 1 de septiembre, 25% el 1 de octubre y 50% el 1 de noviembre.",
  ],
  [
    "Modesto",
    "Stanislaus",
    false,
    "Renew the Modesto annual business license tax",
    "fee",
    "$1,500 per year",
    "https://www.modestogov.com/310/Fees-Taxes-and-Deadlines",
    "Ejemplo comercial de enero: $50 de impuesto de licencia, $100 de depósito y $4 estatales. Los negocios del centro también pagan un impuesto distrital sobre ingresos brutos, con tope anual de $1,500.",
  ],
  [
    "Modesto",
    "Stanislaus",
    false,
    "Renew the Modesto annual business license tax",
    "penalty",
    "5% per month",
    "https://www.modestogov.com/310/Fees-Taxes-and-Deadlines",
    "Los cargos de licencia y los impuestos Mil o del distrito del centro acumulan un 5% mensual por atraso, hasta el 25%; cuenta el matasellos.",
  ],
  [
    "Capitola",
    "Santa Cruz",
    false,
    "Pay the Capitola business license renewal tax by January 15",
    "description",
    "discontinuance form within 30 days",
    "https://www.cityofcapitola.gov/643/Business-Licenses",
    "La licencia vence el 31 de diciembre; renueve a más tardar el 15 de enero aunque no reciba aviso. La recepción o el matasellos tardío generan cargos. Si deja de operar en Capitola, presente el formulario de cese en un plazo de 30 días.",
  ],
  [
    "Manhattan Beach",
    "Los Angeles",
    false,
    "Obtain and renew a Manhattan Beach business license",
    "description",
    "still return the renewal form",
    "https://www.manhattanbeach.gov/home/showdocument?id=56577&t=638811839321770000#page=3",
    "El año fiscal abarca de marzo a febrero; la renovación queda en mora desde el 1 de mayo. Los negocios exentos aún presentan el formulario de renovación. Cambiar de titular o mudarse dentro de la ciudad requiere una nueva solicitud y revisión urbanística.",
  ],
  [
    "Manhattan Beach",
    "Los Angeles",
    false,
    "Obtain and renew a Manhattan Beach business license",
    "description",
    "in-city move needs a new application",
    "https://www.manhattanbeach.gov/home/showdocument?id=56577&t=638811839321770000#page=3",
    "El año fiscal abarca de marzo a febrero; la renovación queda en mora desde el 1 de mayo. Los negocios exentos aún presentan el formulario de renovación. Cambiar de titular o mudarse dentro de la ciudad requiere una nueva solicitud y revisión urbanística.",
  ],
] as const;
function textFor(item: ComplianceItem | undefined, field: "fee" | "penalty" | "description") {
  return field === "fee" ? item?.cost.note : field === "penalty" ? item?.penalty?.note : item?.description;
}
it.each(cases)(
  "shows the checked local fee or rule for %s",
  (city, county, unincorporated, title, field, fragment, source, spanish) => {
    const profile: BusinessProfile = {
      state: "CA",
      city,
      county,
      entityType: "llc",
      isFormed: true,
      inUnincorporatedArea: unincorporated,
    };
    const result = evaluate(profile, { asOf: "2027-01-05" });
    const item = result.items.find((x) => x.title === title);
    expect(textFor(item, field)).toContain(fragment);
    expect([item?.url].flat()).toContain(source);
    expect(
      textFor(
        localize(result, es).items.find((x) => x.id === item?.id),
        field,
      ),
    ).toBe(spanish);
    expect(
      evaluate(
        { ...profile, state: "OR", city: "Portland", county: "Multnomah" },
        { asOf: "2027-01-05" },
      ).items.some((x) => x.title === title),
    ).toBe(false);
  },
);
