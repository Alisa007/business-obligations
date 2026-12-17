import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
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
