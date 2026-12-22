import { expect, it } from "vitest";
import { evaluate, localize, type BusinessProfile, type ComplianceItem } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Capitola",
    "Santa Cruz",
    false,
    "Obtain a Capitola business license or tax certificate",
    "fee",
    "$25",
    "https://www.cityofcapitola.gov/643/Business-Licenses",
    "Sume al impuesto aplicable $25 por la solicitud nueva y $4 estatales.",
  ],
  [
    "Rialto",
    "San Bernardino",
    false,
    "Obtain and renew a Rialto business license",
    "fee",
    "$79",
    "https://www.rialtoca.gov/204/Business-Licensing",
    "Para licencias comerciales o de contratistas externos, sume $47.30 al solicitar o $32.40 al renovar, más $4 estatales. Rialto indica un impuesto de $100 para A, B o varias categorías C y $79 para una sola especialidad C.",
  ],
  [
    "Rialto",
    "San Bernardino",
    true,
    "Obtain Rialto's separate home occupation permit and license",
    "fee",
    "$25.90",
    "https://www.rialtoca.gov/204/Business-Licensing",
    "El trámite de la licencia para operar en casa cuesta $40.40 al solicitar o $25.90 al renovar, más $4 estatales. El permiso urbanístico cuesta $45.90 por separado.",
  ],
  [
    "Encinitas",
    "San Diego",
    false,
    "Obtain a Encinitas business license or tax certificate",
    "description",
    "location or owner changes",
    "https://www.encinitasca.gov/home/showpublisheddocument/8063/638464456427670000#page=1",
    "Encinitas exige registro, no una licencia general, incluso a negocios temporales o de fuera. Presente un registro nuevo si cambia la ubicación o el titular; los certificados no se transfieren.",
  ],
  [
    "Del Mar",
    "San Diego",
    false,
    "Obtain a Del Mar business license or tax certificate",
    "fee",
    "$30 minimum",
    "https://www.delmar.ca.us/m/faq?cat=18",
    "La licencia no se prorratea. Del Mar calcula el impuesto con los ingresos estimados desde el inicio hasta el 31 de diciembre e indica un mínimo de $30.",
  ],
  [
    "Del Mar",
    "San Diego",
    false,
    "Renew a Del Mar business license by December 31",
    "penalty",
    "20% of delinquent tax",
    "https://www.delmar.ca.us/m/faq?cat=18",
    "Si no se recibe el pago de renovación a más tardar el 31 de enero, la ciudad cobra el 20% mensual del impuesto atrasado. El vencimiento de la renovación sigue siendo el 31 de diciembre.",
  ],
  [
    "Solana Beach",
    "San Diego",
    false,
    "Obtain and renew a Solana Beach business certificate",
    "fee",
    "$127",
    "https://www.cityofsolanabeach.ca.gov/sites/default/files/Solana%20Beach/Finance/Business%20Certificates/2026%20Business%20Certificate%20Application.pdf#page=2",
    "La solicitud de 2026 indica $317 para locales en la ciudad, $127 para casas o quioscos y $95 para negocios de fuera, más $4 estatales y los cargos de ocupación correspondientes. En línea se añade el 2,95% con tarjeta o $0,75 por cheque electrónico.",
  ],
  [
    "Solana Beach",
    "San Diego",
    false,
    "Obtain and renew a Solana Beach business certificate",
    "description",
    "closes existing certificates",
    "https://www.cityofsolanabeach.ca.gov/en/node/3861",
    "Obtenga un certificado si su negocio se ubica u opera en Solana Beach. Los certificados nuevos de octubre a diciembre también cubren el siguiente año natural. La ciudad cierra los certificados existentes si no recibe el pago de renovación a más tardar el 31 de enero de 2027.",
  ],
  [
    "Vista",
    "San Diego",
    false,
    "Obtain and renew the Vista business license",
    "fee",
    "up to $15,000",
    "https://www.vista.gov/home/showpublisheddocument/30293/638548171316370000#page=2",
    "Para comercio minorista, servicios y profesiones, la tabla municipal parte de $15 con ingresos brutos de hasta $15,000, más $4 estatales. Otros tramos o categorías pueden variar.",
  ],
  [
    "San Marcos",
    "San Diego",
    false,
    "Obtain and renew the San Marcos business license",
    "fee",
    "2% by card",
    "https://www.sanmarcosca.gov/City-Government/Finance/Business-Licenses",
    "El impuesto de licencia es independiente de las tarifas administrativas y estatales. La tabla se basa en el número de empleados (incluidos propietarios y personal a tiempo parcial), la clase de contratista estatal o la actividad fuera de la ciudad. Confirme la categoría aplicable al presupuestar. El pago en línea añade un 2% con tarjeta o $1 con cheque electrónico.",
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
