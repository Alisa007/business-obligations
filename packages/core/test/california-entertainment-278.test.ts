import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const rows = [
  {
    city: "Roseville",
    county: "Placer",
    isCounty: false,
    title: "Check Roseville’s entertainment establishment permit",
    description:
      "For covered entertainment open to the public, check the Police Department permit before operating. The entertainment chapter distinguishes DJs and dancing from ambient recorded music and exempts some invitation-only events. This is not the city’s temporary land-use approval.",
    titleEs: "Verifique el permiso de establecimiento de entretenimiento de Roseville",
    descEs:
      "Para entretenimiento cubierto abierto al público, consulte el permiso de la Policía antes de operar. El capítulo distingue DJ y baile de la música ambiental grabada y exime algunos eventos solo por invitación. No es la aprobación urbanística temporal.",
    links: ["https://www.roseville.ca.gov/police/resources/permits.php", "https://ecode360.com/42759011"],
  },
  {
    city: "Santa Ana",
    county: "Orange",
    isCounty: false,
    title: "Check Santa Ana’s entertainment permit category",
    description:
      "Use the city application to check the category for amplified music, dancing and operation after hours. The city’s packet distinguishes Category 1, with none of those features, from activities requiring an entertainment permit. Check any separate planning conditions on the premises.",
    titleEs: "Verifique la categoría del permiso de entretenimiento de Santa Ana",
    descEs:
      "Use la solicitud municipal para verificar la categoría según la música amplificada, el baile y el horario nocturno. El formulario distingue la categoría 1, sin esas características, de las actividades que requieren permiso de entretenimiento. Revise las condiciones urbanísticas separadas del local.",
    links: [
      "https://storage.googleapis.com/proudcity/santaanaca/uploads/2022/03/Entertainment-Permit-Complete-Packet-Editable.pdf",
      "https://library.municode.com/ca/santa_ana/codes/code_of_ordinances?nodeId=PTIITHCO_CH41ZO_ARTIIUSDIENPR_S41-194ACDWUNUR",
    ],
  },
  {
    city: "West Hollywood",
    county: "Los Angeles",
    isCounty: false,
    title: "Check West Hollywood’s incidental entertainment permit",
    description:
      "If entertainment is secondary to a commercial use, check the administrative permit or any higher-level permit. The code lists karaoke and live ambient music in specified businesses. Live amplified music or vocals and dancing are not allowed under the ordinary incidental route; check the separate temporary-use or special-event provisions where applicable.",
    titleEs: "Verifique el permiso de entretenimiento incidental de West Hollywood",
    descEs:
      "Si el entretenimiento es secundario al uso comercial, consulte el permiso administrativo u otro de nivel superior. El código enumera karaoke y música ambiental en vivo en ciertos negocios. La música o voz en vivo amplificada y el baile no se permiten por esta vía ordinaria; consulte las reglas separadas de uso temporal o eventos especiales, si corresponden.",
    links: ["https://ecode360.com/46116121"],
  },
  {
    city: "Burbank",
    county: "Los Angeles",
    isCounty: false,
    title: "Check Burbank’s permit for places of entertainment",
    description:
      "Owners or operators of a covered entertainment venue need the applicable license and permit before offering covered acts. File with Community Development. The code lets applicants combine the entertainment and public-dancing permit applications where both apply, and lists exemptions.",
    titleEs: "Verifique el permiso de Burbank para locales de entretenimiento",
    descEs:
      "Los propietarios u operadores de locales cubiertos necesitan la licencia y el permiso que correspondan antes de ofrecer actuaciones cubiertas. Presente la solicitud a Desarrollo Comunitario. El código permite combinar las solicitudes de entretenimiento y baile público cuando ambas corresponden y enumera exenciones.",
    links: ["https://ecode360.com/50604172"],
  },
  {
    city: "Glendale",
    county: "Los Angeles",
    isCounty: false,
    title: "Check Glendale’s live-entertainment business license tag",
    description:
      "For covered live entertainment, check the live-entertainment tag for the entertainment business license, rather than relying on ordinary business registration. The code treats public dancing separately and provides an exception for holders of a current, valid special district license. Check applicable zoning as well.",
    titleEs: "Verifique el endoso de Glendale para entretenimiento en vivo",
    descEs:
      "Para entretenimiento en vivo cubierto, consulte el endoso de la licencia comercial de entretenimiento. El registro comercial ordinario no basta. El código trata por separado el baile público y prevé una excepción para titulares de una licencia de distrito especial vigente. Revise también la zonificación.",
    links: [
      "https://ecode360.com/43342777",
      "https://www.glendaleca.gov/government/departments/community-development/neighborhood-services/licensing",
    ],
  },
  {
    city: "Ventura",
    county: "Ventura",
    isCounty: false,
    title: "Check Ventura’s administrative entertainment permit",
    description:
      "Ventura lists recurring entertainment at a business, such as weekly restaurant concerts, under its administrative Entertainment Permit. Use the city’s forms and check separately for a temporary special-event or alcohol-use approval if the activity calls for one.",
    titleEs: "Verifique el permiso administrativo de entretenimiento de Ventura",
    descEs:
      "Ventura incluye el entretenimiento habitual de un negocio, como conciertos semanales en un restaurante, en su permiso administrativo de entretenimiento. Consulte los formularios municipales y verifique por separado si corresponde un permiso temporal de evento especial o de venta de alcohol.",
    links: [
      "https://www.cityofventura.ca.gov/2822/Permit-Types-and-Processing-Guide",
      "https://www.cityofventura.ca.gov/2040/Application-Materials-and-Forms",
    ],
  },
  {
    city: "Santa Barbara",
    county: "Santa Barbara",
    isCounty: false,
    title: "Choose Santa Barbara’s permit for dancing with live entertainment",
    description:
      "If patrons will dance to live music, check the Police Department’s Live Entertainment dance application and its operating conditions. The city lists separate Limited Dance and Nightclub routes; select the form matching the proposed activity rather than using a general event application.",
    titleEs: "Elija el permiso de Santa Barbara para baile con entretenimiento en vivo",
    descEs:
      "Si los clientes bailarán con música en vivo, consulte la solicitud de baile con entretenimiento en vivo de la Policía y sus condiciones. La ciudad también ofrece trámites separados para baile limitado y clubes nocturnos; elija el formulario de la actividad prevista, no una solicitud general para eventos.",
    links: [
      "https://santabarbaraca.gov/business/business-permits",
      "https://santabarbaraca.gov/sites/default/files/documents/Business/Dance%20Permits/Live%20Entertainment%20Dance%20Permit.pdf",
    ],
  },
  {
    city: "Santa Cruz",
    county: "Santa Cruz",
    isCounty: false,
    title: "Choose Santa Cruz’s full or incidental entertainment permit",
    description:
      "Santa Cruz Police lists separate full and incidental entertainment applications. For live amplified entertainment, obtain the applicable Planning use permit before Police approval. Check which application fits the operation and follow its renewal instructions if you continue offering entertainment.",
    titleEs: "Elija el permiso de entretenimiento completo o incidental de Santa Cruz",
    descEs:
      "La Policía de Santa Cruz publica solicitudes separadas para entretenimiento completo e incidental. Para entretenimiento en vivo amplificado, obtenga el permiso de uso de Planificación antes de la aprobación policial. Verifique qué solicitud corresponde y siga sus instrucciones de renovación si continúa ofreciendo entretenimiento.",
    links: [
      "https://www.santacruzca.gov/Government/City-Departments/Police/Permits-and-Forms",
      "https://www.santacruzca.gov/files/assets/city/v/1/pd/documents/permits-and-forms/entertainment-permit-app-january-2025.pdf",
    ],
  },
  {
    city: "Modesto",
    county: "Stanislaus",
    isCounty: false,
    title: "Check Modesto’s Business Entertainment Permit",
    description:
      "For a covered place of entertainment, use the city’s Business Entertainment Permit process. The city lists exceptions for ambient music only, occupancy limits below 75, and venues hosting only private events. An event outside the permitted premises may require separate special-event approval.",
    titleEs: "Verifique el permiso comercial de entretenimiento de Modesto",
    descEs:
      "Para un establecimiento cubierto, use el trámite municipal de permiso comercial de entretenimiento. La ciudad enumera excepciones para solo música ambiental, aforo menor de 75 y locales que solo celebran eventos privados. Un evento fuera del local autorizado puede requerir un permiso separado de evento especial.",
    links: ["https://www.modestogov.com/2446/Entertainment-Permits", "https://www.modestogov.com/m/faq"],
  },
  {
    city: null,
    county: "Los Angeles",
    isCounty: true,
    title: "Check Los Angeles County’s entertainment business license",
    description:
      "For a business in unincorporated Los Angeles County, check whether the planned entertainment is among the activities licensed by the county Treasurer and Tax Collector. This entry does not apply City of Los Angeles rules; Malibu, Santa Clarita and Westlake Village are separately identified as county contract cities in the county guidance.",
    titleEs: "Verifique la licencia comercial de entretenimiento del Condado de Los Angeles",
    descEs:
      "Para un negocio en una zona no incorporada del Condado de Los Angeles, verifique si el entretenimiento previsto está entre las actividades autorizadas por la Tesorería y Recaudación del condado. Esta ficha no aplica las reglas de la Ciudad de Los Angeles. La guía del condado identifica por separado a Malibu, Santa Clarita y Westlake Village como ciudades contratantes.",
    links: [
      "https://ttc.lacounty.gov/business-license-requirements-2/",
      "https://ttc.lacounty.gov/business-license-general-information/",
    ],
  },
];

it.each(rows)("checks the official entertainment route: $title", (row) => {
  const asOf = "2026-12-16";
  const p: BusinessProfile = {
    state: "CA",
    city: row.city ?? "Los Angeles",
    county: row.county,
    inUnincorporatedArea: row.isCounty,
    entityType: "llc",
    naics: "722511",
    activities: ["public-entertainment"],
  };
  const read = (x: BusinessProfile) =>
    evaluate({ ...x, isFormed: true }, { asOf }).items.find((i) => i.title === row.title);
  const item = read(p);
  expect(item).toMatchObject({
    jurisdiction: row.isCounty ? "county" : "city",
    category: "permit",
    description: row.description,
  });
  expect(item?.url).toEqual(expect.arrayContaining(row.links));
  expect(read({ ...p, activities: ["event-venue"] })?.description).toBe(row.description);
  expect(localizeText(item?.title ?? "", es)).toBe(row.titleEs);
  expect(localizeText(item?.description ?? "", es)).toBe(row.descEs);
  expect(read({ ...p, inUnincorporatedArea: !row.isCounty })).toBeUndefined();
  if (row.isCounty) {
    expect(read({ ...p, city: "Anaheim", county: "Orange" })).toBeUndefined();
  }
  expect(read({ ...p, activities: [] })).toBeUndefined();
  expect(read({ ...p, activities: ["special-event"] })).toBeUndefined();
  expect(
    planLaunch(p, { startDate: asOf }).steps.find((x) => x.item.title === row.title)?.item.description,
  ).toBe(row.description);
  expect(item?.nextDue).toBeUndefined();
  const cal = buildCalendar({ ...p, isFormed: true }, { from: asOf, to: "2028-01-01" });
  expect(cal.events.some((x) => x.title === row.title)).toBe(false);
  expect(toICS(cal.events)).not.toContain(row.title);
});
