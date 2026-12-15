import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const rows = [
  [
    "Fremont",
    "Alameda",
    "Check Fremont’s permit triggers for a private-property event",
    "Fremont can require a Special Event Permit on private property when the event uses vendors or needs a temporary alcohol license or a permit for a tent, stage or other temporary structure. Check the city’s full trigger list before assuming a private site is exempt.",
    "Verifique cuándo Fremont exige permiso para un evento en predio privado",
    "Fremont puede exigir un permiso especial en un predio privado si el evento incluye vendedores o requiere licencia temporal de alcohol o permiso para una carpa, escenario u otra estructura. Consulte todos los supuestos municipales antes de asumir que el predio privado está exento.",
    "https://www.fremont.gov/permits/special-event-permit",
  ],
  [
    "Sunnyvale",
    "Santa Clara",
    "Choose Sunnyvale’s special event or miscellaneous plan permit",
    "For a covered temporary outdoor use, a street closure or significant effects on traffic, parking, safety or other public services can require a Special Event Permit. If a use is open and advertised to the public and does not require that permit, obtain a Miscellaneous Plan Permit. Do not apply for both for the same temporary use under this rule.",
    "Elija entre los permisos de evento y de plan en Sunnyvale",
    "Para un uso temporal al aire libre cubierto, cerrar una calle o afectar de forma importante el tráfico, estacionamiento, seguridad u otros servicios puede exigir un permiso de evento especial. Si el uso se anuncia y está abierto al público y no requiere ese permiso, obtenga un permiso de plan diverso. No solicite ambos por el mismo uso en virtud de esta regla.",
    "https://ecode360.com/42731917",
  ],
  [
    "Long Beach",
    "Los Angeles",
    "Check Long Beach’s one-day permit for occasional entertainment",
    "A business without an annual entertainment permit may need a one-day Occasional Event Permit for live music or other entertainment on private business property. Confirm the applicable route and include a site diagram that marks the entertainment and clear exits. Do not assume a business license authorizes entertainment.",
    "Verifique el permiso de un día para entretenimiento ocasional en Long Beach",
    "Un negocio sin permiso anual de entretenimiento puede necesitar un permiso de evento ocasional de un día para música en vivo u otro entretenimiento en su predio privado. Confirme el trámite y adjunte un plano que indique el entretenimiento y las salidas despejadas. No suponga que la licencia comercial autoriza el entretenimiento.",
    "https://www.longbeach.gov/special-events-filming/occasional-event-permits-oep/",
  ],
  [
    "Santa Clara",
    "Santa Clara",
    "Submit Santa Clara’s temporary-use application and searchable site plans",
    "For a covered temporary use, use Santa Clara’s online planning application. Submit searchable letter-size PDFs and draw plans to scale with dimensions. Check the temporary-use checklist and current fee schedule; this planning process is not the permit for occupying an unfinished building.",
    "Presente la solicitud de uso temporal y planos consultables en Santa Clara",
    "Para un uso temporal cubierto, use la solicitud de Planeación en línea. Presente PDF de tamaño carta con texto consultable y planos a escala con dimensiones. Revise la lista de requisitos y las tarifas vigentes; este trámite no permite ocupar un edificio sin terminar.",
    "https://www.santaclaraca.gov/home/showpublisheddocument/81727/639045959322800000",
  ],
  [
    "Cupertino",
    "Santa Clara",
    "Plan Cupertino’s permit for an outdoor event outside normal operations",
    "Cupertino treats an outdoor activity not ordinarily conducted by the business at the site, such as a grand opening or outdoor sale, as a special event. The city recommends applying about 30 days ahead. Show accessibility, restrooms and guest parking on the plan; the lead Planning review may involve other departments.",
    "Planifique el permiso de Cupertino para un evento al aire libre fuera de la operación normal",
    "Cupertino considera evento especial una actividad al aire libre que el negocio no realiza habitualmente allí, como una inauguración o una venta exterior. La ciudad aconseja solicitar el permiso unos 30 días antes. Indique en el plano accesibilidad, baños y estacionamiento; Planeación puede coordinar con otras áreas.",
    "https://www.cupertino.gov/Your-City/Departments/Community-Development/Planning/Non-Residential/Special-Event-Information",
  ],
  [
    "Livermore",
    "Alameda",
    "Check Livermore’s planning rules for a temporary use on private property",
    "For a short-term activity on private property, check whether Livermore requires a Temporary Use Permit under its land development rules before you advertise or set up. The city provides a separate special-event route for activity on public property; your venue choice determines which instructions to start with.",
    "Verifique las reglas de Livermore para un uso temporal en un predio privado",
    "Antes de anunciar o montar una actividad breve en un predio privado, verifique si Livermore exige un permiso de uso temporal conforme a sus reglas urbanísticas. La ciudad ofrece un trámite de eventos distinto para predios públicos; la ubicación indica qué instrucciones seguir primero.",
    "https://www.livermoreca.gov/departments/community-development/special-events",
  ],
  [
    "San Ramon",
    "Contra Costa",
    "Route a San Ramon temporary event by public or private site",
    "Use the Temporary Use Permit route for covered short-term activity on private property. Obtain a property owner or agent signature and include a site plan and operating hours. Temporary uses on public property or in the right-of-way follow the Parks and Community Services Special Events Permit route instead.",
    "Elija el trámite en San Ramon según el predio sea público o privado",
    "Para una actividad breve cubierta en un predio privado, use el permiso de uso temporal. Adjunte la firma del propietario o agente, el plano y el horario. Los usos temporales en predios públicos o en la vía pública siguen el permiso de eventos de Parques y Servicios Comunitarios.",
    "https://sanramon.ca.gov/cms/One.aspx?pageId=11594775&portalId=10826130",
  ],
  [
    "Pleasanton",
    "Alameda",
    "Check whether Pleasanton’s outdoor event needs conditional approval",
    "Pleasanton’s zoning administrator reviews temporary outdoor event applications against the city’s criteria. If the event does not meet those criteria, the temporary conditional use permit route applies. Keep any public-safety and venue approvals separate from the planning determination.",
    "Verifique si Pleasanton exige autorización condicional para un evento al aire libre",
    "El administrador de zonificación de Pleasanton revisa las solicitudes de eventos temporales según los criterios municipales. Si el evento no los cumple, corresponde el permiso condicional de uso temporal. Las aprobaciones de seguridad y del lugar son independientes de la decisión de Planeación.",
    "https://ecode360.com/43036263",
  ],
  [
    "San Leandro",
    "Alameda",
    "Check San Leandro’s planning permit for events on your property",
    "For a temporary private-site activity such as a parking-lot sale or fundraiser, check Planning’s Temporary Use Permit process and what the property’s zoning allows. San Leandro’s code also lists seasonal sales and temporary assembly uses. A regular city business license is not the event approval.",
    "Verifique el permiso de Planeación de San Leandro para eventos en su predio",
    "Para una actividad temporal en un predio privado, como una venta en estacionamiento o una recaudación, consulte el permiso de uso temporal de Planeación y lo que admite la zonificación. El código incluye ventas de temporada y reuniones temporales. La licencia comercial ordinaria no autoriza el evento.",
    "https://www.sanleandro.org/1590/MDG---Special-Event-Permits",
  ],
  [
    "Dublin",
    "Alameda",
    "Use Dublin’s online temporary-use planning route for covered events",
    "Dublin lists seasonal activities and outdoor sales by established businesses under its Temporary Use Permit process. Check the city’s handout for the applicable category and supporting plans, and file through the planning portal rather than treating the business license as the event permit.",
    "Use el trámite en línea de Dublin para eventos de uso temporal cubiertos",
    "Dublin incluye actividades de temporada y ventas al aire libre de negocios establecidos en su trámite de uso temporal. Consulte la categoría y los planos exigidos en la guía de la ciudad y presente la solicitud en el portal de Planeación; la licencia comercial no sustituye el permiso del evento.",
    "https://www.dublin.ca.gov/DocumentCenter/View/20530/19-Temp-Use-Permit-TUP-Regulations-dd-reviewed",
  ],
] as const;
it.each(rows)(
  "checks the local temporary event route in %s",
  (city, county, title, description, titleEs, descEs, source) => {
    const asOf = "2026-12-15";
    const p: BusinessProfile = {
      state: "CA",
      city,
      county,
      entityType: "llc",
      activities: ["special-event"],
    };
    const read = (p: BusinessProfile) =>
      evaluate({ ...p, isFormed: true }, { asOf }).items.find((x) => x.title === title);
    const item = read(p);
    expect(item).toMatchObject({ description, jurisdiction: "city", category: "permit" });
    expect(item?.url).toContain(source);
    expect(read({ ...p, activities: ["event-organizer"] })?.description).toBe(description);
    expect(localizeText(item?.title ?? "", es)).toBe(titleEs);
    expect(localizeText(item?.description ?? "", es)).toBe(descEs);
    expect(read({ ...p, inUnincorporatedArea: true })).toBeUndefined();
    expect(read({ ...p, activities: [] })).toBeUndefined();
    expect(
      planLaunch(p, { startDate: asOf }).steps.find((x) => x.item.title === title)?.item.description,
    ).toBe(description);
    expect(item?.nextDue).toBeUndefined();
    const cal = buildCalendar({ ...p, isFormed: true }, { from: asOf, to: "2028-01-01" });
    expect(cal.events.some((x) => x.title === title)).toBe(false);
    expect(toICS(cal.events)).not.toContain(title);
  },
);
