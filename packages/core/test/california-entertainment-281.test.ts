import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const rows = [
  {
    city: "Artesia",
    county: "Los Angeles",
    title: "Choose Artesia’s long-term or temporary entertainment permit",
    description:
      "For covered live entertainment in a restaurant, bar or other business, check the long-term or temporary permit route. The city’s definition excludes instrumental or mechanical music alone and public dances with their own permit. Check the remaining definitions and exceptions for your activity.",
    titleEs: "Elija el permiso de entretenimiento temporal o de largo plazo de Artesia",
    descEs:
      "Para entretenimiento en vivo cubierto en un restaurante, bar u otro negocio, consulte el trámite temporal o de largo plazo. La definición excluye la música instrumental o mecánica por sí sola y los bailes públicos que ya tienen permiso propio. Revise las demás definiciones y excepciones.",
    links: ["https://ecode360.com/43214780"],
  },
  {
    city: "Hayward",
    county: "Alameda",
    title: "Check Hayward’s Limited Entertainment Permit for indoor amplified sound",
    description:
      "Hayward’s Limited Entertainment Permit covers eligible small-scale amplified entertainment indoors when it is secondary to the main use. Apply through the e-Permit Portal and check the required materials. Ask Planning about a different route if the entertainment is the primary use or does not meet the limited criteria.",
    titleEs: "Verifique el permiso limitado de Hayward para sonido amplificado en interiores",
    descEs:
      "El permiso limitado de Hayward cubre el entretenimiento amplificado de pequeña escala en interiores cuando es secundario al uso principal y reúne los requisitos. Presente la solicitud en el portal electrónico y revise los documentos requeridos. Consulte a Planificación si se trata del uso principal o no cumple los criterios.",
    links: ["https://hayward-ca.gov/services/permits/limited-entertainment-permit"],
  },
  {
    city: "Upland",
    county: "San Bernardino",
    title: "Check Upland’s live entertainment permit and existing approvals",
    description:
      "Before offering covered live entertainment open to the public, check the city’s written permit. The chapter lists exceptions, including certain venues with a Conditional Use Permit that expressly approves live entertainment, and certain temporary events where the special-event permit allows it.",
    titleEs: "Verifique el permiso de entretenimiento en vivo de Upland y las aprobaciones existentes",
    descEs:
      "Antes de ofrecer entretenimiento en vivo cubierto y abierto al público, consulte el permiso municipal por escrito. El capítulo enumera excepciones, incluidos ciertos locales cuyo permiso de uso condicional autoriza expresamente el entretenimiento y ciertos eventos temporales cuyo permiso lo permite.",
    links: ["https://ecode360.com/44424361"],
  },
  {
    city: "South Gate",
    county: "Los Angeles",
    title: "Check South Gate’s entertainment business permit",
    description:
      "For covered public-facing performances, check the entertainment application in the business regulation chapter. Its definition excludes mechanical music alone. Also check the planning permit procedure for the address; an entertainment business permit is not a substitute for applicable land-use approval.",
    titleEs: "Verifique el permiso comercial de entretenimiento de South Gate",
    descEs:
      "Para actuaciones cubiertas dirigidas al público, consulte la solicitud del capítulo de regulación comercial. Su definición excluye la música mecánica por sí sola. Consulte también el trámite urbanístico para la dirección; el permiso comercial de entretenimiento no sustituye la aprobación de uso de suelo aplicable.",
    links: ["https://ecode360.com/48125248", "https://ecode360.com/48151861"],
  },
  {
    city: "Manteca",
    county: "San Joaquin",
    title: "Check Manteca’s public or private dance permit",
    description:
      "For covered public or private dancing on the premises, check the city’s dance permit and its exclusions. The chapter also treats certain live music performances without seating for each patron as public dances. Other city or state licenses do not by themselves satisfy this permit requirement.",
    titleEs: "Verifique el permiso de baile público o privado de Manteca",
    descEs:
      "Para baile público o privado cubierto en el local, revise el permiso municipal y sus exclusiones. El capítulo también trata algunas actuaciones de música en vivo sin asiento para cada cliente como bailes públicos. Otras licencias municipales o estatales no cumplen por sí solas este requisito.",
    links: ["https://ecode360.com/44084640"],
  },
  {
    city: "Downey",
    county: "Los Angeles",
    title: "Check Downey’s public dance hall or café entertainment permit",
    description:
      "For covered public dancing, dance halls or café entertainment, check the permit issued by the police chief. The code treats qualifying civic dances and dancing clubs differently: an application is still submitted for the police chief to confirm the classification.",
    titleEs: "Verifique el permiso de salón de baile público o entretenimiento de café de Downey",
    descEs:
      "Para baile público, salones de baile o entretenimiento de café cubiertos, consulte el permiso del jefe de Policía. El código trata de manera distinta algunos bailes cívicos y clubes de baile: se presenta una solicitud para que el jefe de Policía confirme la clasificación.",
    links: ["https://ecode360.com/44397043"],
  },
  {
    city: "San Leandro",
    county: "Alameda",
    title: "Check San Leandro’s zoning use permit for recurring entertainment",
    description:
      "Check the zoning district and the city’s Entertainment Events definition for regular programming. The definition can cover qualifying events scheduled on more than six days in a calendar year. Some districts require a use permit even when entertainment is accessory to a permitted business. This is separate from one-time temporary-use review.",
    titleEs: "Verifique el permiso de uso de San Leandro para entretenimiento recurrente",
    descEs:
      "Revise el distrito urbanístico y la definición municipal de eventos de entretenimiento si ofrecerá programación habitual. La definición puede cubrir eventos que reúnan los requisitos y se programen en más de seis días del año natural. Algunos distritos exigen permiso de uso incluso cuando el entretenimiento es accesorio a un negocio permitido. Es distinto de la revisión temporal para un solo evento.",
    links: ["https://ecode360.com/44058357", "https://ecode360.com/44057577"],
  },
  {
    city: "Lakewood",
    county: "Los Angeles",
    title: "Check Lakewood’s permit for places of entertainment",
    description:
      "For covered entertainment at a restaurant, hotel or other venue, check the business permit chapter. It distinguishes entertainment permits from separately permitted public dances and excludes certain licensed theaters, concert halls and similar venues. Check the applicable category before applying.",
    titleEs: "Verifique el permiso para locales de entretenimiento de Lakewood",
    descEs:
      "Para entretenimiento cubierto en un restaurante, hotel u otro local, consulte el capítulo de permisos comerciales. Distingue el permiso de entretenimiento del permiso separado para bailes públicos y excluye ciertos teatros, salas de conciertos y locales similares con licencia. Verifique la categoría antes de solicitarla.",
    links: ["https://ecode360.com/45609844"],
  },
  {
    city: "Ontario",
    county: "San Bernardino",
    title: "Check Ontario’s zoning approval for live entertainment",
    description:
      "Check the zoning district and whether live entertainment is part of another business or the main use. In the Downtown Mixed Use district, the code distinguishes an administrative route tied to an eligible full-service restaurant or alcoholic beverage manufacturer’s tasting room from the Conditional Use Permit route for standalone entertainment. Check the address and proposal with Planning.",
    titleEs: "Verifique la aprobación urbanística de Ontario para entretenimiento en vivo",
    descEs:
      "Revise el distrito y si el entretenimiento en vivo forma parte de otro negocio o es el uso principal. En el distrito céntrico de uso mixto, el código distingue la aprobación administrativa vinculada a un restaurante de servicio completo que reúna los requisitos o a una sala de degustación de un fabricante de bebidas alcohólicas, del permiso de uso condicional para un local independiente de entretenimiento. Consulte la dirección y la propuesta con Planificación.",
    links: [
      "https://content.ontarioca.gov/sites/default/files/2025-06/Chapter%205.0%20-%20Zoning%20and%20Land%20Use_Rev%2002-18-2025.pdf#page=43",
      "https://content.ontarioca.gov/sites/default/files/2025-01/FILLABLE%20FORM_Application_Admin%20Use%20Permit%20-%20Downtown_Rev%209.9.2024.pdf#page=12",
    ],
  },
  {
    city: "Chula Vista",
    county: "San Diego",
    title: "Check Chula Vista’s public dance or dance hall license",
    description:
      "For a covered dance or dance hall business, check the city’s separate Dance/Dance Halls license category. The city lists it per location and identifies police review for regulated businesses. Confirm the proposed activities with Business Licensing rather than relying on an ordinary business license or an unrelated temporary event permit.",
    titleEs: "Verifique la licencia de baile público o salón de baile de Chula Vista",
    descEs:
      "Para un negocio de baile o salón de baile cubierto, consulte la categoría municipal separada de bailes y salones de baile. La ciudad la enumera por local e indica revisión policial para negocios regulados. Confirme las actividades propuestas con Licencias Comerciales en vez de depender de la licencia ordinaria o de un permiso temporal no relacionado.",
    links: ["https://www.chulavistaca.gov/416/Business-License-Taxes-Fees"],
  },
];
it.each(rows)("checks the entertainment permit route: $title", (r) => {
  const asOf = "2026-12-16";
  const p: BusinessProfile = {
    state: "CA",
    city: r.city,
    county: r.county,
    entityType: "llc",
    naics: "722511",
    activities: ["public-entertainment"],
  };
  const itemFor = (q: BusinessProfile) =>
    evaluate({ ...q, isFormed: true }, { asOf }).items.find((i) => i.title === r.title);
  const i = itemFor(p);
  expect(i).toMatchObject({ description: r.description, category: "permit", jurisdiction: "city" });
  expect(i?.url).toEqual(expect.arrayContaining(r.links));
  expect(itemFor({ ...p, activities: ["event-venue"] })?.description).toBe(r.description);
  expect(localizeText(i?.title ?? "", es)).toBe(r.titleEs);
  expect(localizeText(i?.description ?? "", es)).toBe(r.descEs);
  expect(itemFor({ ...p, inUnincorporatedArea: true })).toBeUndefined();
  expect(itemFor({ ...p, activities: [] })).toBeUndefined();
  expect(itemFor({ ...p, activities: ["special-event"] })).toBeUndefined();
  expect(
    planLaunch(p, { startDate: asOf }).steps.find((s) => s.item.title === r.title)?.item.description,
  ).toBe(r.description);
  expect(i?.nextDue).toBeUndefined();
  const c = buildCalendar({ ...p, isFormed: true }, { from: asOf, to: "2028-01-01" });
  expect(c.events.some((e) => e.title === r.title)).toBe(false);
  expect(toICS(c.events)).not.toContain(r.title);
});
