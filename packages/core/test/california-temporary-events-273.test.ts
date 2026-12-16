import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const rows = [
  [
    "Carlsbad",
    "San Diego",
    "Check Carlsbad’s private-property permit for a small temporary event",
    "For a small commercial event or fundraiser on nonresidential private property, check whether Carlsbad’s ministerial Private Property Permit applies. Use the city’s site-plan checklist and confirm the event does not require use of public property outside the pathway’s limits. Events that do not qualify may need a Planning approval or a separate citywide event permit.",
    "Verifique el permiso de Carlsbad para un evento pequeño en predio privado",
    "Para un evento comercial pequeño o una recaudación en un predio privado no residencial, verifique si corresponde el permiso simplificado de predio privado. Revise la lista del plano y confirme que no se use propiedad pública fuera de los límites del trámite. Si no cumple, puede corresponder una aprobación de Planeación u otro permiso de evento.",
    "https://www.carlsbadca.gov/departments/community-development/permit-center/private-property-events",
  ],
  [
    "Oxnard",
    "Ventura",
    "Use Oxnard’s temporary-use permit for an event affecting public property",
    "Oxnard requires a Temporary Use Permit for special events that affect public property. Submit at least 90 days ahead for large events and city-park events, or at least 30 days ahead for small events. Check the separate park or other approvals listed in the city’s application checklist.",
    "Use el permiso de uso temporal de Oxnard si el evento afecta predios públicos",
    "Oxnard exige un permiso de uso temporal para eventos especiales que afectan propiedad pública. Presente la solicitud al menos 90 días antes para eventos grandes o en parques municipales, o al menos 30 días antes para eventos pequeños. Revise las aprobaciones separadas de parques u otras áreas en la lista de la ciudad.",
    "https://www.oxnard.gov/city-managers-office/special-events",
  ],
  [
    "Oceanside",
    "San Diego",
    "Check Oceanside’s event permit for a temporary change of site use",
    "Oceanside’s Special Event Permit can apply to an organized event that uses or affects public property and to a temporary private-site use that differs from the site’s current land use. Use the event application instructions; a private address does not itself exempt the event.",
    "Consulte el permiso de Oceanside para un evento que cambie temporalmente el uso del predio",
    "El permiso de evento especial de Oceanside puede corresponder a un evento organizado que use o afecte propiedad pública, o a un uso temporal privado distinto del uso actual del predio. Consulte las instrucciones de solicitud; una dirección privada no exime por sí sola al evento.",
    "https://www.ci.oceanside.ca.us/government/parks-recreation/special-events/applications",
  ],
  [
    "Roseville",
    "Placer",
    "Check Roseville’s separate planning routes for temporary outdoor uses",
    "Roseville’s temporary-use rules distinguish a Zoning Clearance Certificate from an Administrative Permit. Ask Planning to classify your outdoor promotion or other temporary activity under Chapter 19.64. Events on public property with a Special Event Permit under Chapter 9.36 follow the separate route described in the code.",
    "Revise los trámites de Planeación de Roseville para usos temporales al aire libre",
    "Las reglas de uso temporal de Roseville distinguen un certificado de conformidad urbanística de un permiso administrativo. Pida a Planeación que clasifique la promoción u otra actividad temporal conforme al capítulo 19.64. Los eventos en propiedad pública con permiso del capítulo 9.36 siguen el trámite separado del código.",
    "https://ecode360.com/42767531",
  ],
  [
    "Palmdale",
    "Los Angeles",
    "Check Palmdale’s permit category for a temporary commercial event",
    "Palmdale lists uses that qualify without an event permit if their conditions are met, uses that require a Temporary Use Permit, and uses that require a Special Event Permit. Check Chapter 17.98 before booking a seasonal sale or a show. A circus, concert or similar event running more than one day must meet the additional conditions listed there.",
    "Verifique la categoría de permiso de Palmdale para un evento comercial temporal",
    "Palmdale distingue usos que no requieren permiso si cumplen sus condiciones, usos con permiso de uso temporal y usos con permiso de evento especial. Revise el capítulo 17.98 antes de programar una venta de temporada o un espectáculo. Un circo, concierto o evento similar de más de un día debe cumplir las condiciones adicionales indicadas.",
    "https://ecode360.com/46606300",
  ],
  [
    "Ventura",
    "Ventura",
    "Get Ventura’s conditional event approval before advertising",
    "For a covered festival or other event affecting city streets, sidewalks, traffic or another public facility, start with Ventura Parks and Recreation’s special event packet. The city asks organizers to wait for conditional approval before publicizing the date or location. The signed permit is issued separately after applicable fees are paid.",
    "Obtenga la aprobación condicional de Ventura antes de anunciar el evento",
    "Para un festival u otro evento cubierto que afecte calles, aceras, tránsito u otra instalación pública, empiece con la solicitud de Parques y Recreación. La ciudad pide esperar la aprobación condicional antes de anunciar la fecha o el lugar. El permiso firmado se emite por separado después del pago de las tarifas correspondientes.",
    "https://www.cityofventura.ca.gov/1734/Special-Event-Permits",
  ],
  [
    "Corona",
    "Riverside",
    "Check Corona’s zoning permit for a covered outdoor grand opening",
    "Corona’s zoning rules can require a Temporary Use Permit for an outdoor grand opening with entertainment at an established licensed business. Start with the Zoning Administrator and check whether the separate special-use rules apply. The code exempts one groundbreaking or ribbon-cutting ceremony per business of no more than two hours from this temporary-use requirement.",
    "Verifique el permiso urbanístico de Corona para una inauguración exterior cubierta",
    "Las reglas urbanísticas de Corona pueden exigir un permiso de uso temporal para una inauguración al aire libre con entretenimiento en un negocio establecido y con licencia. Consulte al administrador de zonificación y revise si se aplica el trámite de uso especial. El código exime de este requisito una ceremonia de primera piedra o corte de cinta por negocio de hasta dos horas.",
    "https://codelibrary.amlegal.com/codes/corona/latest/corona_ca/0-0-0-56141",
  ],
  [
    "Simi Valley",
    "Ventura",
    "Use Simi Valley’s advance application for a covered special event",
    "For a covered festival, car show or similar event, use Simi Valley’s Special Event Permit application. The city form recommends a complete application 45 days before the event to allow review. Supply the expected daily attendance and whether the event uses amplified sound so the city can review the proposed setup.",
    "Use la solicitud anticipada de Simi Valley para un evento especial cubierto",
    "Para un festival, exhibición de autos o evento similar cubierto, use la solicitud de permiso de evento especial de Simi Valley. El formulario recomienda presentarla completa 45 días antes para permitir la revisión. Indique la asistencia diaria prevista y si habrá sonido amplificado para que la ciudad revise el montaje.",
    "https://www.simivalley.org/home/showpublisheddocument/20947/637805976852130000",
  ],
  [
    "San Marcos",
    "San Diego",
    "Check San Marcos’s permit for an event outside normal city services",
    "San Marcos directs organizers to its Special Event Permit process for events outside the scope of the city’s normal services. Describe the proposed activities and location to Parks and Recreation and confirm the fees for the event type and services required. Do not assume a facility reservation covers the event.",
    "Verifique el permiso de San Marcos para eventos fuera de los servicios municipales habituales",
    "San Marcos dirige al trámite de permiso de evento especial los eventos fuera del alcance de sus servicios habituales. Describa a Parques y Recreación las actividades y el lugar, y confirme las tarifas según el tipo de evento y los servicios necesarios. No suponga que reservar una instalación autoriza el evento.",
    "https://www.sanmarcosca.gov/Parks-Recreation/Special-Events/Special-Event-Permits",
  ],
  [
    "Long Beach",
    "Los Angeles",
    "Check Long Beach’s permit for a private food-truck gathering",
    "For a short-term organized food-truck gathering on private commercial property, use Long Beach’s Mobile Food Facility Event Permit route. If the event includes amplified entertainment, the city directs it to the one-day Occasional Event Permit instead. Each vendor still needs its applicable operating approvals; regularly operating at a private site follows a separate Planning route.",
    "Verifique el permiso de Long Beach para una reunión privada de camiones de comida",
    "Para una reunión breve y organizada de camiones de comida en un predio comercial privado, use el permiso de evento de instalaciones móviles de alimentos de Long Beach. Si hay entretenimiento amplificado, corresponde el permiso de evento ocasional de un día. Cada vendedor aún necesita sus autorizaciones; la operación regular en un predio privado sigue otro trámite de Planeación.",
    "https://www.longbeach.gov/finance/business-info/business-licenses/mobile-food-facilities/",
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
