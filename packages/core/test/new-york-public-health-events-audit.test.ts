import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const tags = {
  public: "ny-part18-public-function-organizer",
  mass: "ny-part7-mass-gathering-organizer",
  both: "ny-part18-part7-same-event-organizer",
  venue: "ny-labor-475-covered-assembly-operator",
} as const;
type Role = keyof typeof tags;
const cases = [
  [
    "mass-gathering-permit",
    "Get a mass gathering permit from the Department of Health",
    "Obtener un permiso de reunión masiva del Departamento de Salud",
    "New York Subpart 7-4 requires a permit before promoting or holding a gathering likely to attract at least 5,000 people and continue for at least 24 continuous hours, excluding a permitted temporary residence operating within its normal scope. Apply to the health authority with jurisdiction on DOH-3915 at least 15 days before advertising and 45 days before the gathering; local requirements may be earlier (Dutchess County requires 60 days before the event; Clinton County requires 90 days before both advertising and the gathering). Confirm the fee with the issuing authority. For the same event subject to Part 7, a separate Part 18 permit is not required, but applicable Part 18 health duties remain.",
    "La Subparte 7-4 de Nueva York exige un permiso antes de promocionar o realizar una concentración que probablemente atraiga al menos a 5.000 personas y dure al menos 24 horas continuas, salvo una residencia temporal autorizada que funcione dentro de su ámbito normal. Solicita a la autoridad sanitaria competente mediante DOH-3915 al menos 15 días antes de anunciarla y 45 días antes del evento; los requisitos locales pueden exigir más antelación (Dutchess exige 60 días antes del evento; Clinton exige 90 días antes tanto de anunciarlo como de realizarlo). Confirma la tarifa con la autoridad emisora. Para el mismo evento sujeto a la Parte 7, no se exige un permiso separado de la Parte 18, pero siguen aplicándose sus obligaciones sanitarias pertinentes.",
    ["mass", "both"],
  ],
  [
    "public-function-permit",
    "Get the New York Part 18 public-function permit",
    "Obtén el permiso de evento público de la Parte 18 de Nueva York",
    "For a scheduled or advertised event open to the public likely to attract at least 5,000 people at any one time, the owner or lessor and the promoter or holder must apply jointly to the competent permit official (NYSDOH or the designated local health authority) before advertising or holding it. A day of a planned multi-day series below that threshold is excluded. Section 18.3(b) requires filing at least 5 days before advertising and 30 days before the first event day; DOH-44 says 15 days before the event, so use the stricter 30-day rule and confirm with NYSDOH. Local deadlines can be earlier; Clinton County requires 60 days before both advertising and the event. Submit an EMS operational plan and requested supplemental materials, plus the crowd-control plan if required by Chapter 288 of 1988. Post the issued permit in the medical unit or function office and observe its specified validity. No separate permit for the same event subject to Part 7.",
    "Para un evento programado o anunciado abierto al público que probablemente reúna al menos a 5.000 personas simultáneamente, el dueño o arrendador y el promotor u organizador deben presentar juntos la solicitud a la autoridad emisora competente (NYSDOH o la autoridad sanitaria local designada) antes de anunciarlo o realizarlo. Se excluye un día de una serie prevista de varios días que no alcance el umbral. La sección 18.3(b) exige solicitarlo al menos 5 días antes del anuncio y 30 días antes del primer día del evento; DOH-44 dice 15 días antes del evento, por lo que sigue la regla más estricta de 30 días y confírmala con NYSDOH. Los plazos locales pueden exigir más antelación; Clinton exige 60 días antes tanto del anuncio como del evento. Presenta un plan operativo de servicios médicos de emergencia y los documentos complementarios solicitados, y el plan de control de multitudes si lo exige el capítulo 288 de 1988. Exhibe el permiso en la unidad médica u oficina del evento y respeta su vigencia indicada. No se exige otro permiso para el mismo evento sujeto a la Parte 7.",
    ["public"],
  ],
  [
    "public-function-medical-staffing",
    "Arrange the required on-site emergency medical staffing",
    "Organiza el personal médico de emergencia exigido en el evento",
    "Under 18.4(a), 5,000–15,000 attendees require one staffed medical facility, at least two EMTs, one ambulance with at least one EMT and a physician available within 15 minutes; 15,001–30,000 require two facilities each with two EMTs, one staffed ambulance and a physician available within 15 minutes. For 30,001–50,000, two such facilities and two staffed ambulances are required, plus an onsite physician; over 50,000 require three staffed ambulances, with two facilities and onsite physician. Provide written notification to local police, fire, municipal and EMS officials for the first three tiers; over 50,000 requires the written public-safety/EMS impact statement with relevant officials' comments. Approved changes are separate.",
    "Según 18.4(a), de 5.000 a 15.000 asistentes se exige una unidad médica con al menos dos técnicos médicos de emergencia (EMT), una ambulancia con al menos un EMT y un médico disponible en 15 minutos; de 15.001 a 30.000, dos unidades con dos EMT cada una, una ambulancia con EMT y médico disponible en 15 minutos. De 30.001 a 50.000 se exigen dos unidades y dos ambulancias con EMT, más un médico presente; por encima de 50.000, tres ambulancias con EMT, dos unidades y médico presente. Documenta avisos escritos a autoridades locales municipales, policiales, de bomberos y emergencias médicas para los tres primeros tramos; por encima de 50.000 se exige una declaración escrita del impacto en seguridad pública y emergencias médicas con comentarios de las autoridades competentes. Las modificaciones autorizadas son independientes.",
    ["public", "both"],
  ],
  [
    "public-function-medical-facility",
    "Equip and identify the event emergency health care facility",
    "Equipa e identifica la unidad sanitaria de emergencia del evento",
    "Each required medical facility must meet 18.2: shelter, suitable lighting, cots or litters, specified patient transfer, resuscitation, oxygen, suction, immobilization and dressing supplies, potable water and two-way radio or telephone to an outside medical facility. Consult the complete official inventory with the EMS provider. Identify it with a visible sign and maintain a safe temperature. A certified, equipped ambulance used as the facility must stay onsite except during patient transport.",
    "Cada unidad médica exigida debe cumplir 18.2: refugio, iluminación adecuada, camillas, material especificado de traslado de pacientes, reanimación, oxígeno, aspiración, inmovilización y curas, agua potable y radio bidireccional o teléfono con un centro médico externo. Consulta el inventario oficial completo con el proveedor de emergencias médicas. Identifícala mediante un letrero visible y mantén una temperatura segura. Una ambulancia certificada y equipada usada como unidad debe permanecer en el lugar salvo cuando transporte pacientes.",
    ["public", "both"],
  ],
  [
    "public-function-medical-adjustments",
    "Obtain approval for changes to event medical arrangements",
    "Obtén aprobación para modificar los servicios médicos del evento",
    "Under 18.4(b), staffing or facility changes and substitution for the first-tier onsite ambulance require the permit official's approval. Advanced life support may substitute for a physician only with approval and qualifying service under 18.4(e); confirm the currently accepted service level with NYSDOH. Supply additional EMS personnel, ambulances, equipment and supplies when required for the event's setting, access or conditions under 18.4(c). Do not self-authorize a reduction.",
    "Según 18.4(b), los cambios de dotación o unidades médicas y la sustitución de la ambulancia presencial del primer tramo requieren aprobación de la autoridad emisora. El soporte vital avanzado solo puede sustituir al médico con aprobación y un servicio que cumpla 18.4(e); confirma con NYSDOH el nivel actualmente aceptado. Proporciona personal adicional, ambulancias, equipos y suministros si se exigen por las características, acceso o condiciones del evento conforme a 18.4(c). No autorices por tu cuenta una reducción.",
    ["public", "both"],
  ],
  [
    "public-function-incident-records",
    "Keep event medical incident records for seven years",
    "Conserva siete años los registros de incidentes médicos del evento",
    "Section 18.4(d) requires a chronological medical incident log and an individual record for every patient receiving emergency treatment on the prescribed forms (see DOH-2342 and current EMS forms). The function sponsor must retain the log and copies of reports for seven years and make them available to NYSDOH on request.",
    "La sección 18.4(d) exige un registro cronológico de incidentes médicos y una ficha individual por cada paciente que reciba atención de emergencia en los formularios prescritos (véase DOH-2342 y los formularios actuales). El patrocinador del evento debe conservar durante siete años el registro y copias de los informes y facilitarlos a NYSDOH cuando se soliciten.",
    ["public", "both"],
  ],
  [
    "public-function-event-report",
    "Complete the required post-event medical report",
    "Completa el informe médico posterior al evento exigido",
    "An operator holding a Part 18 permit must send DOH-2332 to the Department of Health regional EMS office within five days after each event, including every individual event under a seasonal permit. For an event covered solely under a Part 7 permit, confirm the post-event report required by its authority; Section 18.4(f) requires reports as directed. Do not assume a universal calendar date.",
    "El operador con permiso de la Parte 18 debe enviar DOH-2332 a la oficina regional de emergencias médicas del Departamento de Salud en los cinco días posteriores a cada evento, incluidos todos los eventos individuales de un permiso de temporada. Para un evento cubierto únicamente por un permiso de la Parte 7, confirma el informe posterior exigido por su autoridad; la sección 18.4(f) requiere los informes que se indiquen. No supongas una fecha universal del calendario.",
    ["public", "both"],
  ],
  [
    "public-function-unexpected-attendance",
    "Increase health resources when attendance exceeds estimates",
    "Aumenta los recursos sanitarios si la asistencia supera la prevista",
    "Under 18.6, if actual attendance is more than 20% above the estimate used to determine supplies, equipment and staffing, the permit holder must immediately provide the additional sanitary facilities, medical equipment, supplies and staff required. Plan for this contingency with the issuing authority.",
    "Según 18.6, si la asistencia real supera en más del 20 % la estimación usada para determinar suministros, equipos y personal, el titular del permiso debe proporcionar inmediatamente las instalaciones sanitarias, equipos médicos, suministros y personal adicionales exigidos. Prevé esta contingencia con la autoridad emisora.",
    ["public", "both"],
  ],
  [
    "mass-gathering-health-plans",
    "Submit mass-gathering health and engineering plans",
    "Presenta los planes sanitarios y de ingeniería de la concentración masiva",
    "Under Subpart 7-4, submit the plans, reports and specifications required by the permit official, including the engineering report and arrangements for potable water, sanitation, drainage, toilets, refuse, sleeping areas, food, medical facilities and fire protection. Construct and make water and sewage facilities operational at least 48 hours before the first gathering day. Confirm local submission and approval procedures with the health authority.",
    "Según la Subparte 7-4, presenta los planos, informes y especificaciones exigidos por la autoridad emisora, incluido el informe de ingeniería y las medidas para agua potable, saneamiento, drenaje, aseos, residuos, zonas de descanso, alimentos, instalaciones médicas y protección contra incendios. Construye y pon en funcionamiento las instalaciones de agua y alcantarillado al menos 48 horas antes del primer día de la concentración. Confirma con la autoridad sanitaria los procedimientos locales de presentación y aprobación.",
    ["mass", "both"],
  ],
  [
    "public-function-crowd-control",
    "File the crowd-control plan for a covered assembly venue",
    "Presenta el plan de control de multitudes del recinto sujeto a la ley",
    "Labor Law 475 applies to specified venues with occupancy capacity at least 5,000: sporting venues and defined live amplified rock or rap concert venues, excluding the listed religious, association, library and school facilities. The operator (primary tenant or responsible manager, owner if none ascertainable) must prepare and file the statutory plan, including applicable alcohol-control programs. For a new venue or existing venue first used for a covered event, file with the State Emergency Management Office 30 days before it, and also file with local police/fire and the responsible state or county law-enforcement agency; governmental own-service cases have a consultation rule. This is not a crowd plan requirement for every event or merely a general attendance threshold.",
    "La Ley Laboral 475 se aplica a determinados recintos con capacidad de al menos 5.000 personas: recintos deportivos y recintos definidos de conciertos en directo de rock o rap amplificado, salvo las instalaciones religiosas, de asociaciones, bibliotecas y escuelas enumeradas. El operador (arrendatario principal o responsable de gestión, o propietario si no se identifica operador) debe preparar y presentar el plan legal, incluidos los programas aplicables de control de alcohol. Para un recinto nuevo o usado por primera vez para un evento cubierto, preséntalo a la Oficina Estatal de Gestión de Emergencias 30 días antes, y también a la policía y bomberos locales y a la autoridad policial estatal o del condado responsable; los organismos públicos con servicios propios tienen una regla de consulta. No es un requisito de plan para cualquier evento ni un mero umbral de asistencia.",
    ["venue"],
  ],
] as const;
const titles = cases.map((r) => r[1]);
const profile = (...roles: Role[]): BusinessProfile => ({
  state: "NY",
  city: "Albany",
  county: "Albany",
  entityType: "llc",
  isFormed: true,
  activities: roles.map((r) => tags[r]),
});
const result = (p: BusinessProfile) => evaluate(p, { asOf: "2026-12-31" });
const matching = (p: BusinessProfile) =>
  result(p).items.filter((i) => (titles as readonly string[]).includes(i.title));

it.each(cases)(
  "localizes and scopes %s",
  (_id, title, translated, description, translatedDescription, roles) => {
    const p = profile(...roles);
    const r = result(p);
    const items = r.items.filter((i) => i.title === title);
    expect(items).toHaveLength(1);
    expect(items[0]?.description).toBe(description);
    expect(items[0]?.jurisdiction).toBe("state");
    expect(items[0]?.state).toBe("NY");
    expect(items[0]?.reason).toBe("The business reported a covered New York event or assembly role");
    const item = localize(r, es).items.find((i) => i.id === items[0]?.id);
    expect(item?.title).toBe(translated);
    expect(item?.description).toBe(translatedDescription);
  },
);

it("uses separate event roles; same event does not duplicate the Part 18 permit", () => {
  expect(
    matching(profile("public"))
      .map((i) => i.title)
      .sort(),
  ).toEqual(
    cases
      .filter((r) => (r[5] as readonly string[]).includes("public"))
      .map((r) => r[1])
      .sort(),
  );
  expect(
    matching(profile("mass"))
      .map((i) => i.title)
      .sort(),
  ).toEqual(
    cases
      .filter((r) => (r[5] as readonly string[]).includes("mass"))
      .map((r) => r[1])
      .sort(),
  );
  expect(
    matching(profile("both"))
      .map((i) => i.title)
      .sort(),
  ).toEqual(
    cases
      .filter((r) => (r[5] as readonly string[]).includes("both"))
      .map((r) => r[1])
      .sort(),
  );
  expect(matching(profile("public", "mass"))).toHaveLength(9);
  expect(matching(profile("venue"))).toHaveLength(1);
  expect(matching(profile())).toHaveLength(0);
  expect(matching({ ...profile(), naics: "711320", activities: ["event-organizer"] })).toHaveLength(0);
  expect(
    matching({ ...profile("public", "both", "venue"), state: "NJ", city: "Newark", county: "Essex" }),
  ).toHaveLength(0);
  expect(
    matching({
      ...profile("public"),
      state: "NJ",
      city: "Newark",
      county: "Essex",
      multistate: [{ state: "NY", salesUsd: 500000 }],
    }),
  ).toHaveLength(0);
  expect(matching({ ...profile("both"), city: "New York", county: "New York" })).toHaveLength(8);
  expect(matching({ ...profile("public"), city: "Buffalo", county: "Erie" })).toHaveLength(7);
});

it("does not turn event-relative deadlines into dated calendar entries", () => {
  const ids = new Set(matching(profile("public", "mass", "venue")).map((i) => i.id));
  expect(ids.size).toBe(10);
  const cal = buildCalendar(profile("public", "mass", "venue"), {
    from: "2026-12-31",
    to: "2030-12-31",
  }).events;
  expect(cal.filter((e) => ids.has(e.itemId))).toHaveLength(0);
  expect(toICS(cal)).not.toContain("Get the New York Part 18 public-function permit");
});

it("preserves separate lodging and public function duties in a combined profile", () => {
  const lodging = "Obtain a permit to operate a New York hotel, motel or cabin colony";
  const p = profile("public");
  const both = {
    ...p,
    activities: [...(p.activities ?? []), "ny-part7-1-confirmed-temporary-residence" as const],
  };
  expect(matching(both)).toHaveLength(7);
  expect(result(both).items.filter((i) => i.title === lodging)).toHaveLength(1);
  expect(result(p).items.filter((i) => i.title === lodging)).toHaveLength(0);
});
