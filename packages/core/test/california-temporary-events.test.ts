import { buildCalendar, evaluate, localizeText, planLaunch, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import { expect, it } from "vitest";

// california-temporary-events-271.test.ts
{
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
}

// california-temporary-events-272.test.ts
{
  const rows = [
    [
      "Cerritos",
      "Los Angeles",
      "Use Cerritos’s temporary-use permit for outdoor special events",
      "Cerritos requires a Temporary Use Permit for covered outdoor special events on private sites such as shopping centers, as well as on outdoor sites intended for public use. Start with the city’s Temporary Use Permit instructions rather than treating the host business license as authorization.",
      "Use el permiso de uso temporal de Cerritos para eventos al aire libre",
      "Cerritos exige un permiso de uso temporal para eventos al aire libre cubiertos en predios privados, como centros comerciales, y en lugares abiertos destinados al uso público. Consulte el trámite municipal; la licencia del negocio anfitrión no autoriza el evento.",
      "https://www.cerritos.gov/business-development/planning-building-and-development/temporary-use-permits/",
    ],
    [
      "Los Angeles",
      "Los Angeles",
      "Check LADBS approval for a temporary special event",
      "For a covered temporary use of a building, property or public way, check the LADBS Temporary Special Event permit and obtain the required Fire Department approval of the layout before applying. Events over seven days or otherwise ineligible normally need a building permit or special approval. LAFD tent approval alone does not complete the LADBS process.",
      "Verifique la aprobación de LADBS para un evento especial temporal",
      "Para un uso temporal cubierto de un edificio, predio o vía pública, consulte el permiso de LADBS y obtenga la aprobación exigida del plano por Bomberos antes de solicitarlo. Los eventos de más de siete días o no elegibles normalmente requieren permiso de construcción o aprobación especial. El permiso de carpa no sustituye este trámite.",
      "https://dbs.lacity.gov/services/inspection/temporary-special-events/temporary-special-event-permits",
    ],
    [
      "Santa Rosa",
      "Sonoma",
      "Check Santa Rosa’s temporary-use route for a private event site",
      "For an event on private nonresidential property within Santa Rosa, check the city’s Temporary Use Permit checklist. The city lists a limit of 21 consecutive days or 36 weekend days within a 12-month period for uses subject to that permit. Use the separate special event instructions when public property or a road closure is involved.",
      "Consulte el uso temporal de Santa Rosa para eventos en predios privados",
      "Para un evento en un predio privado no residencial dentro de Santa Rosa, consulte la lista del permiso de uso temporal. La ciudad indica un límite de 21 días consecutivos o 36 días de fin de semana en 12 meses para usos sujetos a ese permiso. Consulte el trámite separado si se usa un predio público o se cierra una vía.",
      "https://www.srcity.org/922/Special-Event-Permit",
    ],
    [
      "Fairfield",
      "Solano",
      "Check Fairfield’s permit for public events on private sites",
      "Fairfield includes certain events open to the public on private nonresidential sites when 75 or more people are involved and traffic and crowd control are likely. Check the city’s separate rules for temporary land uses and whether the proposed event is minor or major; the city lists submission lead times of at least 60 or 90 days, respectively.",
      "Verifique el permiso de Fairfield para eventos públicos en predios privados",
      "Fairfield incluye ciertos eventos abiertos al público en predios privados no residenciales que reúnen a 75 personas o más y probablemente requieren control del tránsito y del público. Consulte las reglas separadas de uso temporal y si el evento es menor o mayor; los plazos mínimos de solicitud indicados son 60 o 90 días, respectivamente.",
      "https://www.fairfield.ca.gov/government/city-departments/parks-and-recreation/facility-park-picnic-rentals/special-events-information",
    ],
    [
      "Temecula",
      "Riverside",
      "Submit Temecula’s temporary-use permit packet before a covered event",
      "Temecula Planning classifies covered private-site temporary uses as minor or major. Submit the application packet and supporting documents at least 30 days before the event. Check any separate Riverside County temporary food approval and other permits that may apply.",
      "Presente el permiso de uso temporal de Temecula antes del evento cubierto",
      "Planeación de Temecula clasifica los usos temporales cubiertos en predios privados como menores o mayores. Presente la solicitud y los documentos al menos 30 días antes del evento. Revise si corresponde una autorización temporal de alimentos del condado de Riverside u otros permisos.",
      "https://www.temeculaca.gov/357/Temporary-Use-Permits",
    ],
    [
      "Rancho Cucamonga",
      "San Bernardino",
      "Check Rancho Cucamonga’s temporary-use permit for commercial events",
      "Covered temporary commercial entertainment events, including festivals, need the city’s Temporary Use Permit before operation. If seeking a master permit for repeating events, submit the proposed days and times and keep the operating characteristics identical across occurrences. Ask Planning about activities outside the approved schedule.",
      "Verifique el permiso de uso temporal de Rancho Cucamonga para eventos comerciales",
      "Los eventos temporales cubiertos de entretenimiento comercial, incluidos festivales, requieren permiso municipal de uso temporal antes de operar. Si solicita un permiso maestro para eventos repetidos, indique días y horas y mantenga las mismas características operativas. Consulte a Planeación sobre actividades fuera del horario aprobado.",
      "https://ecode360.com/43294623",
    ],
    [
      "Salinas",
      "Monterey",
      "Check Salinas’s planning permit for temporary use of land",
      "Salinas’s zoning code lists outdoor retail sales, trade fairs, street fairs and similar temporary uses as possible temporary land uses. Check with the city planner for the permit and the applicable zoning findings before setting up; the business license is not a substitute for the site approval.",
      "Consulte el permiso de Planeación de Salinas para uso temporal del terreno",
      "El código de Salinas incluye ventas al aire libre, ferias comerciales, ferias callejeras y actividades similares entre los posibles usos temporales del terreno. Antes de instalarse, consulte a Planeación sobre el permiso y los criterios urbanísticos; la licencia comercial no reemplaza la aprobación del predio.",
      "https://library.municode.com/ca/salinas/codes/code_of_ordinances?nodeId=PTIITHCO_CH37ZO_ARTVSUREAPALDI_DIV2PALOOULI_S37-50.510PAARPLRE",
    ],
    [
      "Richmond",
      "Contra Costa",
      "Check whether Richmond treats a public-facing event as a special event",
      "Richmond may classify an event to which the public is invited on private or public property as a special event if it affects surrounding property, public health or safety, or conflicts with another land-use rule. Use the police department’s permit checklist to check the proposed event; a private venue alone does not resolve applicability.",
      "Compruebe si Richmond clasifica un evento abierto al público como evento especial",
      "Richmond puede clasificar un evento abierto al público, en predio público o privado, como evento especial si afecta a los predios vecinos, a la salud o a la seguridad pública, o si entra en conflicto con otra norma de uso. Consulte la lista de la Policía; un predio privado no determina por sí solo si se exige permiso.",
      "https://www.richmondca.gov/2593/Special-Events-and-Film-Permits",
    ],
    [
      "Santa Barbara",
      "Santa Barbara",
      "Check Santa Barbara’s temporary-use permit and existing site conditions",
      "For a short-term use that differs from the site’s normal operations, check Planning’s Temporary Use Permit criteria and applicable exemptions. Before applying, review existing conditional use approvals that might limit event frequency. Public streets, parks, beaches and city facilities typically follow a separate process; check coastal review if relevant.",
      "Revise el permiso de uso temporal y las condiciones del predio en Santa Barbara",
      "Para un uso breve distinto de la operación habitual del predio, revise los criterios y exenciones del permiso temporal de Planeación. Antes de solicitarlo, revise aprobaciones condicionales vigentes que podrían limitar la frecuencia de eventos. Las calles, parques, playas e instalaciones municipales suelen tener otro trámite; verifique la revisión costera cuando corresponda.",
      "https://santabarbaraca.gov/sites/default/files/documents/Services/Planning%20Handouts%20-%20updated/Temporary%20Use%20Permit.pdf",
    ],
    [
      "Concord",
      "Contra Costa",
      "Check Concord Planning’s administrative permit for a major temporary event",
      "Concord Planning identifies major temporary events such as fairs, outdoor exhibits and promotional events as needing an Administrative Permit. For an exclusively private site, check this planning route instead of assuming the public-property Special Event portal handles it. Other approvals may apply for alcohol, entertainment, structures or electrical connections.",
      "Consulte el permiso administrativo de Concord para un evento temporal mayor",
      "Planeación de Concord identifica las ferias, exposiciones al aire libre y eventos promocionales mayores como actividades que requieren permiso administrativo. Si el predio es únicamente privado, consulte este trámite en vez de suponer que sirve el portal de eventos en predios públicos. Pueden corresponder permisos adicionales de alcohol, entretenimiento, estructuras o conexiones eléctricas.",
      "https://www.cityofconcord.org/DocumentCenter/View/182/Special-Event-Permits-PDF",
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
}

// california-temporary-events-273.test.ts
{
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
}
