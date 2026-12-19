import { expect, it } from "vitest";
import { evaluate, localize, type BusinessProfile, type ComplianceItem } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Anaheim",
    "Orange",
    false,
    "Obtain and renew an Anaheim business tax certificate",
    "fee",
    "$40",
    "https://www.anaheim.gov/ArchiveCenter/ViewFile/Item/1010#page=139",
    "En 2026–27 el cargo de trámite es $40 para altas, renovaciones y cambios, además del impuesto aplicable.",
  ],
  [
    "Anaheim",
    "Orange",
    true,
    "Get a home occupation permit with your Anaheim business license",
    "description",
    "no separate",
    "https://www.anaheim.net/623/Home-Based-Business",
    "Presente el permiso de actividad en casa con la solicitud de licencia de Anaheim. La ciudad cobra los cargos ordinarios de la licencia, sin cargo separado por el permiso.",
  ],
  [
    "Campbell",
    "Santa Clara",
    false,
    "Check the Campbell business license rules",
    "fee",
    "$137",
    "https://campbellca.gov/DocumentCenter/View/29859/Business-License-Fees---Effective-July-1-2026",
    "Desde el 1 de julio de 2026, los comercios minoristas con 1–5 empleados pagan $137 más $4 estatales; consulte la tabla para otras clases y cargos urbanísticos.",
  ],
  [
    "Campbell",
    "Santa Clara",
    true,
    "Get Campbell’s home occupation permit in addition to the business license",
    "fee",
    "$84",
    "https://www.campbellca.gov/DocumentCenter/View/29705/FY-2027-Master-Fee-Schedule---Effective-July-1-2026",
    "Desde el 1 de julio de 2026, la autorización urbanística de nivel 1 para operar en casa cuesta $84, aparte de la licencia comercial.",
  ],
  [
    "Diamond Bar",
    "Los Angeles",
    false,
    "Check Diamond Bar’s business license renewal or fee exemption",
    "fee",
    "$283",
    "https://www.diamondbarca.gov/DocumentCenter/View/11534/Business-License-and-Zoning-Clearance-Application-2026#page=1",
    "El formulario de julio de 2026 indica $283 con autorización urbanística, $168 para solicitantes de fuera y $42 para renovar; incluye el cargo estatal.",
  ],
  [
    "Diamond Bar",
    "Los Angeles",
    false,
    "Check Diamond Bar’s business license renewal or fee exemption",
    "description",
    "at least 30 days",
    "https://gocodebook.com/library/us/ca/diamond-bar/title-5-business-licensing-1/chapter-5.00-business-licenses-generally",
    "El código municipal exige renovar y pagar al menos 30 días antes del vencimiento; revise su aviso. Los negocios exentos del cargo, incluidas las organizaciones sin fines de lucro, deben registrarse.",
  ],
  [
    "Dublin",
    "Alameda",
    false,
    "Apply for an initial City of Dublin business license",
    "description",
    "$73",
    "https://www.dublin.ca.gov/2480/Application-Forms",
    "Presente una solicitud nueva para actividades sujetas a licencia en Dublin, aun si opera desde fuera. Si trabaja desde casa, adjunte el cuestionario complementario. Desde el 1 de julio de 2026, cambiar de dirección dentro de la ciudad o transferir la titularidad cuesta $73; no es una renovación ordinaria.",
  ],
  [
    "Chula Vista",
    "San Diego",
    false,
    "Apply for a new Chula Vista business license",
    "fee",
    "full next year",
    "https://www.chulavistaca.gov/416/Business-License-Taxes-Fees",
    "La ciudad prorratea el impuesto por trimestre. Las solicitudes tramitadas de octubre a diciembre pagan ese trimestre y todo el año siguiente; revise el cargo de zonificación separado.",
  ],
  [
    "Saratoga",
    "Santa Clara",
    false,
    "Obtain and renew a Saratoga business license",
    "fee",
    "owe no business license tax",
    "https://www.saratoga.ca.us/DocumentCenter/View/5998/Business-License-Tax-and-Fee-Worksheet-FY-25-26#page=1",
    "El impuesto varía según la clase. Las organizaciones sin fines de lucro no pagan el impuesto de licencia, pero deben registrarse, renovar cada año y pagar los cargos de trámite aplicables.",
  ],
  [
    "Saratoga",
    "Santa Clara",
    false,
    "Obtain and renew a Saratoga business license",
    "penalty",
    "after 30 days",
    "https://www.saratoga.ca.us/DocumentCenter/View/5998/Business-License-Tax-and-Fee-Worksheet-FY-25-26#page=1",
    "Si no paga después de 30 días, se cobra el 10% del impuesto más el 10% por cada mes adicional, sin superar el impuesto original.",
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
