import { assert, expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Riverside",
    "Check Riverside County’s short-term rental certificate",
    "Get a county certificate for a covered unincorporated rental and renew it annually on the anniversary of its original issue date. Idyllwild and Temecula Wine Country have separate caps and lottery eligibility rules.",
    "Obtén un certificado del condado para un alquiler sujeto a la norma en zona no incorporada y renuévalo cada año en el aniversario de su emisión original. Idyllwild y Temecula Wine Country tienen cupos y sorteos con requisitos propios.",
    ["https://rivcocob.org/sites/g/files/aldnop311/files/2026-09/927.3_1.pdf"],
    true,
  ],
  [
    "Palm Springs",
    "Check Palm Springs’ neighborhood cap before applying",
    "Check the city’s current Organized Neighborhood map. At the 20% cap, a new regular Vacation Rental Registration Certificate application is returned; check the waitlist. Junior Certificates are not counted against the cap and allow at most six rental contracts per calendar year. The cap does not cancel existing certificates.",
    "Consulta el mapa municipal vigente. Al llegar al cupo del 20 %, se devuelve la solicitud de un certificado ordinario nuevo; consulta la lista de espera. Los certificados Junior no se cuentan para el cupo y permiten como máximo seis contratos por año calendario. El cupo no cancela certificados vigentes.",
    [
      "https://ecode360.com/51504291",
      "https://www.palmspringsca.gov/government/departments/special-program-compliance/vacation-rentals/applying-for-a-vr-certificate/junior-vacation-rental-certificate",
    ],
    false,
  ],
  [
    "Palm Springs",
    "Check Palm Springs vacation rental or homeshare registration",
    "Obtain the city certificate before operating a covered vacation rental or homeshare and renew it annually. Homeshare means the owner remains on the property throughout the guest’s stay. A lodging tax account is not the operating certificate.",
    "Obtén el certificado municipal antes de operar un alquiler vacacional o alojamiento compartido sujeto a la norma y renuévalo cada año. Para alojamiento compartido, el propietario permanece en la propiedad durante toda la estancia. Una cuenta del impuesto de hospedaje no sustituye el certificado.",
    ["https://ecode360.com/51504291"],
    false,
  ],
  [
    "Palm Springs",
    "Check the minimum rental term for a Palm Springs ADU",
    "If the unit is an accessory or junior accessory dwelling unit (ADU or JADU), Palm Springs prohibits rental terms shorter than 30 days, regardless of when it was created. A homeshare registration does not override this zoning rule.",
    "Si se trata de una vivienda accesoria o accesoria pequeña (ADU o JADU), Palm Springs prohíbe alquilarla por menos de 30 días, sin importar cuándo se creó. El registro de alojamiento compartido no anula esta norma de zonificación.",
    ["https://ecode360.com/51504291"],
    false,
  ],
  [
    "Palm Springs",
    "Check Palm Springs vacation rental requirements after a sale",
    "If ownership changes, the vacation rental certificate expires. The buyer must obtain a new certificate before operating; the seller or listing agent must cancel the old certificate within seven days after the sale or disposal.",
    "Si cambia la propiedad, vence el certificado de alquiler vacacional. El comprador debe obtener uno nuevo antes de operar; el vendedor o su agente debe cancelar el certificado anterior dentro de los siete días posteriores a la venta o cesión.",
    ["https://ecode360.com/51504291"],
    false,
  ],
  [
    "La Quinta",
    "Check La Quinta vacation rental and business license renewals",
    "If you already hold a vacation rental permit, renew it and the business license annually before they expire. The city opens online renewal 60 days before expiration and says approval can take up to 30 days after submission.",
    "Si ya tienes un permiso de alquiler vacacional, renuévalo junto con la licencia comercial cada año antes de que venzan. El municipio abre la renovación en línea 60 días antes del vencimiento e indica que la aprobación puede tardar hasta 30 días desde la presentación.",
    [
      "https://www.laquintaca.gov/connect/short-term-vacation-rentals/stvr-all-forms",
      "https://laquinta.munirevs.com/faq/",
    ],
    false,
  ],
  [
    "Cathedral City",
    "Prepare for the Cathedral City vacation rental inspection",
    "For a covered short-term vacation rental, submit the owner’s signed consent to inspection. The city conducts a health and safety inspection before issuing a new permit or renewal, including checking authorized bedrooms and safety equipment.",
    "Para un alquiler vacacional de corta duración sujeto a la norma, presenta el consentimiento de inspección firmado por el propietario. El municipio realiza una inspección de salud y seguridad antes de emitir o renovar el permiso y revisa, entre otros puntos, los dormitorios autorizados y el equipo de seguridad.",
    ["https://ecode360.com/43666977"],
    false,
  ],
  [
    "Indian Wells",
    "Check Indian Wells’ minimum rental stay",
    "For a restricted permit, the seven-consecutive-night minimum applies only within the authorized BNP Paribas and WTA tournament windows. Do not assume a restricted permit allows rentals outside those windows. Check the applicable permit class, business license, and any HOA provision with the city.",
    "Para un permiso restringido, el mínimo de siete noches consecutivas se aplica solo en los períodos autorizados de BNP Paribas y WTA. No supongas que el permiso permite alquilar fuera de esos períodos. Confirma con el municipio la clase de permiso, la licencia comercial y las reglas de la asociación de propietarios.",
    ["https://ecode360.com/IN4940/laws/LF2818303.pdf#page=5"],
    false,
  ],
  [
    "Indian Wells",
    "Check Indian Wells’ lodging tax schedule for your residential rental permit",
    "Unrestricted permit holders file and pay by the 30th day after each calendar quarter. Restricted permit holders file and pay by the 30th day after each month the permit authorized operation under a BNP Paribas or WTA tournament provision. Zero-balance reporting still applies.",
    "Los titulares de permisos sin restricciones declaran y pagan a más tardar el día 30 posterior a cada trimestre calendario. Los titulares de permisos restringidos declaran y pagan a más tardar el día 30 posterior a cada mes en que el permiso autorizó operar conforme a las disposiciones de BNP Paribas o WTA. Se declara incluso sin saldo a pagar.",
    ["https://ecode360.com/IN4940/laws/LF2818303.pdf#page=5"],
    false,
  ],
  [
    "Palm Desert",
    "Check Palm Desert short-term rental permit renewal",
    "Renew annually if the property remains eligible. The city advises filing at least 30 days before expiration; the code also requires active operation in the prior calendar year. Renewal does not override the separate HPR restrictions.",
    "Renueva cada año si la propiedad sigue siendo elegible. El municipio aconseja presentar la solicitud al menos 30 días antes del vencimiento; el código exige además actividad durante el año calendario anterior. La renovación no anula las restricciones específicas de HPR.",
    ["https://ecode360.com/45674167", "https://www.palmdesert.gov/businesses/short-term-rental"],
    false,
  ],
  [
    "Palm Desert",
    "Check Palm Desert rental permits after buying a property",
    "If you buy an eligible property and intend to continue short-term rentals, apply within 30 days after the change of ownership and obtain your own permit before renting. A seller’s permit does not transfer or guarantee eligibility.",
    "Si compras una propiedad elegible y quieres continuar los alquileres de corta duración, presenta la solicitud dentro de los 30 días posteriores al cambio de propietario y obtén tu permiso antes de alquilar. El permiso del vendedor no se transfiere ni garantiza la elegibilidad.",
    ["https://ecode360.com/45674167"],
    false,
  ],
] as const;
const asOf = "2026-12-20";
it.each(cases)("%s: %s", (city, title, desc, spanish, urls, countyOnly) => {
  const profile: BusinessProfile = {
    entityType: "llc",
    state: "CA",
    county: "Riverside",
    city: countyOnly ? "Idyllwild" : city,
    activities: ["short-term-rental"],
    inUnincorporatedArea: countyOnly,
    formationDate: "2026-12-01",
  };
  const result = evaluate(profile, { asOf });
  const row = result.items.find((i) => i.title === title);
  assert(row);
  expect(row.description).toBe(desc);
  expect(urls.every((u) => row.url.includes(u))).toBe(true);
  expect(localize(result, es).items.find((i) => i.id === row.id)?.description).toBe(spanish);
  const ordinary = evaluate({ ...profile, activities: ["hotel"] }, { asOf });
  expect(ordinary.items.some((i) => i.title === title)).toBe(false);
  if (countyOnly || row.kind === "prompt") {
    const wrongSide = evaluate(
      { ...profile, city: countyOnly ? "Riverside" : city, inUnincorporatedArea: !countyOnly },
      { asOf },
    );
    expect(wrongSide.items.some((i) => i.title === title)).toBe(false);
  }
  const calendar = buildCalendar(profile, { from: asOf });
  expect(toICS(calendar.events)).not.toContain(title);
});
