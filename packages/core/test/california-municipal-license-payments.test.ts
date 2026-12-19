import { expect, it } from "vitest";
import { evaluate, localize, type BusinessProfile, type ComplianceItem } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Azusa",
    "Los Angeles",
    false,
    "Obtain and renew an Azusa business license",
    "fee",
    "$200",
    "https://www.azusaca.gov/DocumentCenter/View/50231/Fee-Schedule-Posted-Online-Final-2-2-26#page=39",
    "La ciudad indica $80 para contratistas externos o negocios de alquiler, $60 para reactivar a un contratista externo y $200 para otras solicitudes nuevas. El impuesto de renovación varía.",
  ],
  [
    "Azusa",
    "Los Angeles",
    false,
    "Obtain and renew an Azusa business license",
    "penalty",
    "15% per month",
    "https://gocodebook.com/library/us/ca/azusa/chapter-18-businesses-1/article-i-in-general",
    "Impuesto anual atrasado: 15% por mes, desde el día 10 de cada mes posterior al vencimiento. Las declaraciones tardías tienen un recargo separado del 5% mensual, con tope del 25%.",
  ],
  [
    "Claremont",
    "Los Angeles",
    false,
    "Apply for the initial Claremont business tax certificate",
    "description",
    "US mail",
    "https://www.claremontca.gov/Business-Development/Business/Pay-Business-Taxes-and-Fees",
    "Tras obtener la aprobación del local, presente la solicitud inicial del certificado fiscal y el pago en persona o por correo postal. El pago en línea solo está disponible para renovaciones. El certificado fiscal no sustituye los permisos urbanísticos.",
  ],
  [
    "Claremont",
    "Los Angeles",
    false,
    "Get the Claremont Business Permit for a commercial location",
    "fee",
    "$93",
    "https://www.claremontca.gov/Business-Development/Business/Pay-Business-Taxes-and-Fees",
    "La ciudad publica $93 por el permiso comercial para locales dentro de la ciudad, aparte del impuesto comercial.",
  ],
  [
    "Claremont",
    "Los Angeles",
    true,
    "Obtain a Claremont home occupation permit before opening",
    "fee",
    "$64",
    "https://www.claremontca.gov/Business-Development/Business/Pay-Business-Taxes-and-Fees",
    "La ciudad publica un cargo de $64 por solicitar el permiso de actividad en casa, aparte del impuesto comercial.",
  ],
  [
    "Pasadena",
    "Los Angeles",
    false,
    "Obtain and renew the Pasadena business license tax",
    "fee",
    "$1 first-year",
    "https://www.cityofpasadena.net/economicdevelopment/business-size/small-business/",
    "El impuesto varía según la clase y el personal. Verifique si reúne los requisitos de la tarifa inicial de $1 de Pasadena antes de presupuestar el impuesto ordinario.",
  ],
  [
    "Pasadena",
    "Los Angeles",
    false,
    "Obtain and renew the Pasadena business license tax",
    "penalty",
    "1.5% monthly",
    "https://gocodebook.com/library/us/ca/pasadena/title-5-business-licenses-and-regulations/article-i-generally/chapter-5.10-license-regulations",
    "El código añade el 25% mensual del impuesto original impago, hasta el 100%, más intereses del 1.5% mensual sobre el saldo.",
  ],
  [
    "Pasadena",
    "Los Angeles",
    false,
    "Obtain and renew the Pasadena business license tax",
    "description",
    "address or staffing",
    "https://www.cityofpasadena.net/finance/licenses/business-licenses/business-license-renew/",
    "Pague el impuesto de licencia antes de operar y renueve antes de la fecha del permiso. Para cambios de nombre, dirección o personal, coordine con Finanzas en vez de pagar una renovación sin cambios. Un nuevo propietario necesita licencia nueva; una mudanza requiere nuevas aprobaciones del local.",
  ],
  [
    "Pasadena",
    "Los Angeles",
    true,
    "Get Pasadena’s Home Occupation Permit approved before getting the business license",
    "fee",
    "$28",
    "https://www.cityofpasadena.net/finance/wp-content/uploads/sites/27/FY-2027-General-Fee-Schedule-Adopted.pdf#page=14",
    "En el ejercicio 2027, la solicitud inicial de permiso e inspección para operar en casa cuesta $28; el impuesto de licencia es aparte.",
  ],
  [
    "Corona",
    "Riverside",
    false,
    "Renew Corona business license",
    "fee",
    "under $5,000",
    "https://www.coronaca.gov/departments/finance/business-license-information",
    "Use la tabla de tarifa fija o de ingresos brutos. La ciudad exime del pago a negocios con ingresos brutos inferiores a $5,000; aun así deben registrarse y acreditar la exención.",
  ],
] as const;
function textFor(item: ComplianceItem | undefined, field: "fee" | "penalty" | "description") {
  return field === "fee" ? item?.cost.note : field === "penalty" ? item?.penalty?.note : item?.description;
}
it.each(cases)(
  "shows the checked local fee or rule for %s",
  (city, county, homeBased, title, field, fragment, source, spanish) => {
    const profile: BusinessProfile = {
      state: "CA",
      city,
      county,
      entityType: "llc",
      isFormed: true,
      inUnincorporatedArea: false,
      homeBased,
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
