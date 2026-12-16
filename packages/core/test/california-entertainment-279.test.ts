import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const rows = [
  {
    city: "San Mateo",
    county: "San Mateo",
    title: "Choose San Mateo’s annual or single-event entertainment permit",
    description:
      "Check the annual entertainment permit for a continuing business and the separate single-event application for a one-time event. Police guidance tells applicants to submit the completed application at least four weeks before the single event or before an annual permit expires. Check the supporting documents for your type of business.",
    titleEs: "Elija el permiso de entretenimiento anual o de evento único de San Mateo",
    descEs:
      "Para un negocio que ofrece entretenimiento habitual, revise el permiso anual. Para un evento único, use la solicitud separada. La Policía indica presentar la solicitud completa con al menos cuatro semanas de antelación al evento o al vencimiento del permiso anual. Revise los documentos exigidos para su negocio.",
    url: "https://www.cityofsanmateo.org/4805/Entertainment-Permit",
  },
  {
    city: "Fremont",
    county: "Alameda",
    title: "Check Fremont’s Place of Entertainment license",
    description:
      "Check Fremont Police’s Place of Entertainment license before offering covered live entertainment. In the application, describe the kind of entertainment, days and hours, and whether it is indoors or outdoors. The license route is separate from the temporary event permit and does not replace applicable planning approvals.",
    titleEs: "Verifique la licencia de local de entretenimiento de Fremont",
    descEs:
      "Consulte la licencia de local de entretenimiento de la Policía antes de ofrecer actuaciones cubiertas. Describa el tipo de entretenimiento, los días y horarios, y si será en interiores o al aire libre. Esta licencia es distinta del permiso temporal de evento y no sustituye las aprobaciones urbanísticas aplicables.",
    url: "https://www.fremontpolice.gov/i-want-to/get-a-permit-or-license/place-of-entertainment-poe",
  },
  {
    city: "Vista",
    county: "San Diego",
    title: "Choose Vista’s live entertainment permit class",
    description:
      "For covered live entertainment at your establishment, check the city's permit class based on alcohol, amplification and dancing. The city directs businesses to apply 45 days before starting entertainment or making certain changes. Check the planning restrictions before offering amplified entertainment outdoors.",
    titleEs: "Elija la categoría del permiso de entretenimiento en vivo de Vista",
    descEs:
      "Para entretenimiento en vivo cubierto en su local, revise la categoría según la venta de alcohol, la amplificación y el baile. La ciudad indica presentar la solicitud 45 días antes de comenzar o realizar ciertos cambios. Consulte las restricciones urbanísticas antes de ofrecer entretenimiento amplificado al aire libre.",
    url: "https://www.vista.gov/business/live-entertainment-permit",
  },
  {
    city: "Huntington Beach",
    county: "Orange",
    title: "Check Huntington Beach’s police entertainment permit",
    description:
      "For entertainment covered by the municipal code, apply to the Police Chief before seeking separate discretionary land-use approval, if needed. The city's exceptions distinguish incidental ambient recordings from a DJ operating the equipment. Check the complete exception before deciding no permit is needed.",
    titleEs: "Verifique el permiso policial de entretenimiento de Huntington Beach",
    descEs:
      "Para entretenimiento cubierto por el código municipal, solicite el permiso al jefe de Policía antes de tramitar una aprobación urbanística discrecional separada, si se requiere. Las excepciones distinguen grabaciones ambientales de un DJ que maneja el equipo. Consulte la excepción completa antes de decidir que no necesita permiso.",
    url: "https://ecode360.com/43794443",
  },
  {
    city: "Paramount",
    county: "Los Angeles",
    title: "Check Paramount’s live entertainment permit for food or drink venues",
    description:
      "If your establishment serves food or beverages for consumption on-site and plans covered amusement or live entertainment, check the City Council permit. The chapter provides for terms of up to one year and ends the permit on a qualifying ownership change. Use the actual permit term rather than assuming a universal renewal date.",
    titleEs: "Verifique el permiso de entretenimiento en vivo para locales de comida o bebida en Paramount",
    descEs:
      "Si su local sirve comida o bebidas para consumo allí y ofrecerá entretenimiento en vivo o una actividad cubierta, revise el permiso del Concejo Municipal. El capítulo prevé plazos de hasta un año y el permiso vence con ciertos cambios de propietario. Use el plazo de su permiso en vez de asumir una fecha universal.",
    url: "https://ecode360.com/43930794",
  },
  {
    city: "Orange",
    county: "Orange",
    title: "Check the City of Orange’s entertainment premises permit",
    description:
      "For covered entertainment open to the public, ask the Business Services Coordinator for the application to the Chief of Police. Check the entertainment premises chapter for exclusions. A regular business license alone is not this entertainment permit.",
    titleEs: "Verifique el permiso de local de entretenimiento de la Ciudad de Orange",
    descEs:
      "Para entretenimiento cubierto abierto al público, solicite al coordinador de Servicios Comerciales el formulario dirigido al jefe de Policía. Revise las exclusiones del capítulo de locales de entretenimiento. La licencia comercial ordinaria no sustituye este permiso.",
    url: "https://ecode360.com/43560923",
  },
  {
    city: "Palm Desert",
    county: "Riverside",
    title: "Check Palm Desert’s entertainment site plan",
    description:
      "For covered entertainment offered regularly during ordinary business hours, file an entertainment site plan with Planning for the business location. If a proposed event falls outside the approved plan, check the separate temporary entertainment permit. Review the code exceptions before applying.",
    titleEs: "Verifique el plan del local de entretenimiento de Palm Desert",
    descEs:
      "Para entretenimiento cubierto y habitual durante el horario comercial, presente a Planificación un plan de entretenimiento para el local. Si un evento queda fuera del plan aprobado, consulte el permiso temporal separado. Revise las excepciones del código antes de solicitarlo.",
    url: "https://ecode360.com/43774365",
  },
  {
    city: "Palm Springs",
    county: "Riverside",
    title: "Check Palm Springs’ public dance or dance hall permit",
    description:
      "If you plan to operate a public dance or public dance hall covered by the code, check the city manager’s permit route. The dance permit is separate from ordinary business licensing. Ask the city which application applies if you plan only a temporary public dance.",
    titleEs: "Verifique el permiso de baile público o salón de baile de Palm Springs",
    descEs:
      "Si piensa organizar un baile público u operar un salón de baile público cubierto por el código, consulte el permiso del administrador municipal. Es distinto de la licencia comercial ordinaria. Si solo planea un baile público temporal, confirme qué solicitud corresponde.",
    url: "https://ecode360.com/42991844",
  },
  {
    city: "Huntington Park",
    county: "Los Angeles",
    title: "Use Huntington Park’s dance and entertainment application",
    description:
      "For a covered dance or entertainment business, check the Community Development application and review checklist. The packet requests an existing city business license and an interior floor plan, and identifies other permit documents to check. Do not assume a business license alone provides entertainment approval.",
    titleEs: "Use la solicitud de baile y entretenimiento de Huntington Park",
    descEs:
      "Para un negocio de baile o entretenimiento cubierto, consulte la solicitud y la lista de revisión de Desarrollo Comunitario. El paquete pide una licencia comercial municipal vigente y un plano interior e identifica otros permisos que deben revisarse. La licencia comercial por sí sola no aprueba el entretenimiento.",
    url: "https://www.hpca.gov/DocumentCenter/View/12131/Dance-and-Entertainment-Permit-Application_Jan2026",
  },
  {
    city: "Bakersfield",
    county: "Kern",
    title: "Check Bakersfield’s public dance or dancehall business permit",
    description:
      "For a covered public dance or dancehall, check the city's business permit rules. The permit applies only to the original applicant and location and cannot be transferred. Review the city's separate operating conditions before planning a dance open to the public.",
    titleEs: "Verifique el permiso comercial de baile público o salón de baile de Bakersfield",
    descEs:
      "Para un baile público o salón de baile cubierto, consulte las reglas del permiso municipal. El permiso solo corresponde al solicitante y al local originales y no es transferible. Revise las condiciones operativas de la ciudad antes de planificar un baile abierto al público.",
    url: "https://content.civicplus.com/api/assets/ca-bakersfield/0ecb1628-fecc-4f1a-a337-0d9d53fcf0fe?cache=1800",
  },
];
it.each(rows)("checks the entertainment permit route in $city", (r) => {
  const asOf = "2026-12-16";
  const profile: BusinessProfile = {
    state: "CA",
    city: r.city,
    county: r.county,
    entityType: "llc",
    naics: "722511",
    activities: ["public-entertainment"],
  };
  const read = (p: BusinessProfile) =>
    evaluate({ ...p, isFormed: true }, { asOf }).items.find((i) => i.title === r.title);
  const item = read(profile);
  expect(item).toMatchObject({ description: r.description, jurisdiction: "city", category: "permit" });
  expect(item?.url).toContain(r.url);
  expect(read({ ...profile, activities: ["event-venue"] })?.description).toBe(r.description);
  expect(localizeText(item?.title ?? "", es)).toBe(r.titleEs);
  expect(localizeText(item?.description ?? "", es)).toBe(r.descEs);
  expect(read({ ...profile, inUnincorporatedArea: true })).toBeUndefined();
  expect(read({ ...profile, activities: [] })).toBeUndefined();
  expect(read({ ...profile, activities: ["special-event"] })).toBeUndefined();
  expect(
    planLaunch(profile, { startDate: asOf }).steps.find((s) => s.item.title === r.title)?.item.description,
  ).toBe(r.description);
  expect(item?.nextDue).toBeUndefined();
  const c = buildCalendar({ ...profile, isFormed: true }, { from: asOf, to: "2028-01-01" });
  expect(c.events.some((e) => e.title === r.title)).toBe(false);
  expect(toICS(c.events)).not.toContain(r.title);
});
