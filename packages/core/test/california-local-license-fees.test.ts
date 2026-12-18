import { expect, it } from "vitest";
import { evaluate, localize, type BusinessProfile, type ComplianceItem } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Burbank",
    "Los Angeles",
    false,
    "Use Burbank’s new portal for business tax and license renewals",
    "fee",
    "$130.70",
    "https://www.burbankca.gov/documents/d/financial-services/fy-2026-27-adopted-fee-schedule-revised-11-5-26-1?download=true#page=60",
    "En 2026–27 el impuesto anual básico es $130.70 por local en las categorías ordinarias, más el cargo por empleado u otro gravamen aplicable. Las categorías especiales tienen tablas separadas.",
  ],
  [
    "Burbank",
    "Los Angeles",
    false,
    "Register a new Burbank business tax account",
    "fee",
    "$51.29",
    "https://www.burbankca.gov/documents/d/financial-services/fy-2026-27-adopted-fee-schedule-revised-11-5-26-1?download=true#page=60",
    "En 2026–27 el registro fiscal cuesta $51.29 más $4 estatales de accesibilidad. La revisión de zonificación y las licencias regulatorias son trámites separados.",
  ],
  [
    "San Ramon",
    "Contra Costa",
    false,
    "Obtain a San Ramon business license or tax certificate",
    "fee",
    "$210.06",
    "https://sanramon.ca.gov/business/srbusiness/business_resources/steps_to_starting_a_business",
    "La ciudad publica un mínimo de $210.06 para la licencia comercial. El permiso de actividad en casa y otras aprobaciones son trámites separados.",
  ],
  [
    "El Cerrito",
    "Contra Costa",
    false,
    "Obtain a El Cerrito business license or tax certificate",
    "fee",
    "$36",
    "https://www.elcerrito.gov/902/Business-License-Renewal-FAQ",
    "Para 2026–27, sume al impuesto de licencia $36 por administración de la renovación y $4 estatales.",
  ],
  [
    "Lemoore",
    "Kings",
    false,
    "Obtain and renew a Lemoore business license",
    "penalty",
    "$14.50",
    "https://www.lemoore.gov/DocumentCenter/View/322/Master-User-Fee-Published-PDF?bidId=#page=8",
    "La tabla vigente desde el 1 de septiembre de 2026 indica $14.50 más el 50% del saldo al primer mes de atraso, o $29 más el 50% al segundo mes.",
  ],
  [
    "Santa Cruz",
    "Santa Cruz",
    false,
    "Obtain and renew a Santa Cruz business license",
    "fee",
    "$7.40",
    "https://www.santacruzca.gov/Government/City-Departments/Finance/Licenses-Fees-and-Taxes",
    "La tabla publica una base de $145.15 para la mayoría, más $2.55, $4.95 o $7.40 por empleado según la clase. Sume $35 al alta o $16 a la renovación, más $4 estatales. Verifique el ajuste anual de enero.",
  ],
  [
    "Santa Barbara",
    "Santa Barbara",
    false,
    "Check Santa Barbara’s inland or coastal rental rules",
    "description",
    "July 10, 2027",
    "https://santabarbaraca.gov/news/council-meeting-recap-october-6-2026",
    "La nueva ordenanza interior rige desde el 11 de enero de 2027. La ciudad exige que los alquileres interiores existentes sin permiso obtengan licencia antes del 10 de julio de 2027. La ordenanza costera aún requiere certificación; verifique la zona de la propiedad.",
  ],
  [
    "Newport Beach",
    "Orange",
    false,
    "Obtain and renew a Newport Beach business license",
    "fee",
    "contractor base is $225",
    "https://newportbeachca.gov/government/departments/finance/revenue-division/business-license",
    "Hasta el 30 de junio de 2027: bases de $237 para locales comerciales, $225 para residenciales o $355 para negocios externos, más $4 estatales. Locales comerciales y contratistas autorizados pagan $12 por empleado W-2 con impuesto a ventas o permiso de vendedor aplicable, o $24 sin él, con topes diferentes. La base de contratistas es $225.",
  ],
  [
    "Alamo",
    "Contra Costa",
    true,
    "Obtain the Contra Costa County business license",
    "penalty",
    "18% annually",
    "https://www.contracosta.ca.gov/10610/BUINESS-LICENSE-INFORMATION",
    "El condado indica una multa del 25% más intereses del 18% anual por pago tardío.",
  ],
  [
    "Redwood City",
    "San Mateo",
    false,
    "Obtain a Redwood City business license or tax certificate",
    "fee",
    "$90",
    "https://www.redwoodcity.org/departments/administrative-services/finance/taxes-assessments-fees/business-licensing/business-license-tax-schedule-prorating-of-business-license-taxes",
    "Desde el 1 de julio de 2026 se aplica la tarifa completa: $90 de registro anual más cargos por empleado, unidad o superficie según la actividad. No use la reducción transitoria del año anterior.",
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
      ...(field === "description" ? { activities: ["short-term-rental"] } : {}),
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
