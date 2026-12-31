import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const tags = {
  covered: "ny-part7-1-confirmed-temporary-residence",
  ancillary: "ny-part7-1-confirmed-integrated-amenities",
  foodOnly: "ny-part7-1-confirmed-integrated-food-only",
  construction: "ny-part7-1-confirmed-construction",
  seasonal: "ny-part7-1-confirmed-noncontinuous-water",
  excluded: "ny-part7-1-confirmed-excluded-residence",
} as const;
type Role = keyof typeof tags;
const cases = [
  [
    "temporary-residence-permit",
    "Obtain a permit to operate a New York hotel, motel or cabin colony",
    "Obtén un permiso para operar un hotel, motel o complejo de cabañas en Nueva York",
    "For a confirmed covered temporary residence under 10 NYCRR 7-1.2, apply on the department form to the permit official at least 60 days before starting operations, existing permit expiry, or changing name, owner or operator. DOH-3915 says 30 days; follow the stricter regulation and confirm local rules. New construction requires the local certificate of occupancy. Permit duration is at most three years, not transferable; it expires on operator change or specified expiry. Post it conspicuously and allow health inspection access. Apply anew before reopening after revocation.",
    "Para una residencia temporal cuya cobertura por 10 NYCRR 7-1.2 esté confirmada, presenta el formulario del departamento a la autoridad emisora al menos 60 días antes de iniciar operaciones, vencer el permiso o cambiar nombre, propietario u operador. DOH-3915 indica 30 días; sigue la norma más estricta y confirma las reglas locales. Las construcciones nuevas requieren el certificado local de ocupación. El permiso dura como máximo tres años, no es transferible y vence al cambiar de operador o en la fecha indicada. Exhibe el permiso visiblemente y permite el acceso para inspecciones sanitarias. Solicita uno nuevo antes de reabrir tras su revocación.",
    ["covered", "ancillary", "construction", "seasonal", "foodOnly"],
  ],
  [
    "temporary-residence-integrated-permit",
    "Confirm included lodging food and recreational facilities",
    "Confirma las instalaciones de alimentación y recreación incluidas en el permiso de alojamiento",
    "Under 7-1.3(h), a swimming pool, bathing beach, recreational spray ground or food service establishment operated as part of a permitted temporary residence does not require a separate health permit under this Subpart; applicable operating standards and inspections still apply. A children's camp requires its own permit. Confirm the local health authority's integrated permit and any separately regulated or independent operation; do not assume all business licenses are waived.",
    "Según 7-1.3(h), una piscina, playa de baño, zona recreativa de agua pulverizada o establecimiento de alimentación que funcione como parte de una residencia temporal autorizada no requiere permiso sanitario separado conforme a esta subparte; siguen aplicándose las normas operativas e inspecciones pertinentes. Un campamento infantil requiere permiso propio. Confirma el permiso integrado con la autoridad sanitaria y toda actividad independiente o regulada por separado; no supongas que se eximen todas las licencias comerciales.",
    ["ancillary", "foodOnly"],
  ],
  [
    "temporary-residence-manager",
    "Designate the responsible lodging facility manager",
    "Designa al responsable de las instalaciones de alojamiento",
    "Under 7-1.5(a)–(b), appoint an individual acceptable to the permit official to maintain the property and respond to life, safety and health matters. The person must be onsite or available whenever occupied or open for occupancy. Post their telephone number or other contact method where occupants can readily access it.",
    "Según 7-1.5(a)–(b), designa a una persona aceptada por la autoridad emisora para mantener la propiedad y responder a asuntos de vida, seguridad y salud. Debe estar presente o disponible siempre que el alojamiento esté ocupado o abierto a ocupación. Exhibe su número de teléfono u otro medio de contacto en un lugar fácilmente accesible para los huéspedes.",
    ["covered", "ancillary", "construction", "seasonal", "foodOnly"],
  ],
  [
    "temporary-residence-health-incidents",
    "Report specified lodging incidents within 24 hours",
    "Notifica en 24 horas los incidentes de alojamiento especificados",
    "Under 7-1.5(c), notify the permit official within 24 hours after learning of covered aquatic-facility injuries or illnesses, suspected potable-water quantity or quality hazards, suspected food- or water-borne illness originating at the residence, carbon monoxide-related illness, or fires reported or called in to a fire or police department. Observe any additional shorter deadlines under other applicable laws.",
    "Según 7-1.5(c), notifica a la autoridad emisora en las 24 horas posteriores a conocer lesiones o enfermedades cubiertas en instalaciones acuáticas, presuntos problemas de cantidad o calidad del agua potable, presunta enfermedad alimentaria o hídrica originada en la residencia, enfermedad por monóxido de carbono o incendios notificados a bomberos o policía. Respeta otros plazos más breves que establezcan las leyes aplicables.",
    ["covered", "ancillary", "construction", "seasonal", "foodOnly"],
  ],
  [
    "temporary-residence-construction-notice",
    "Notify the health authority 60 days before lodging construction",
    "Notifica a la autoridad sanitaria 60 días antes de construir o modificar el alojamiento",
    "Under 7-1.7(a), notify the permit official at least 60 days before starting construction to modify a covered temporary residence or develop or convert a property into one. Use the acceptable notice form, supplying property name/address, brief project description and notifier contact details. This is separate from the 60-day operating-permit application.",
    "Según 7-1.7(a), notifica a la autoridad emisora al menos 60 días antes de iniciar obras para modificar una residencia temporal cubierta, desarrollar una propiedad o convertirla en una de ellas. Usa el formulario de aviso aceptado e indica nombre y ubicación del inmueble, breve descripción del proyecto y datos de contacto de quien notifica. Es independiente de la solicitud de permiso de funcionamiento con 60 días de antelación.",
    ["construction"],
  ],
  [
    "temporary-residence-construction-compliance",
    "Keep lodging construction approvals available for health review",
    "Mantén disponibles las aprobaciones de construcción para la revisión sanitaria",
    "Under 7-1.7(b), new construction, alterations, additions, improvements and occupancy changes must meet applicable building requirements. Keep building permits, certificate of occupancy or compliance, and approved plans available for the health official. If required, submit the fire-safety construction compliance certificate signed by a New York licensed engineer or registered architect before permit issuance or occupancy of the new or modified facilities.",
    "Según 7-1.7(b), las nuevas construcciones, reformas, ampliaciones, mejoras y cambios de ocupación deben cumplir los requisitos de construcción aplicables. Conserva el permiso de construcción, certificado de ocupación o cumplimiento y planos aprobados disponibles para la autoridad sanitaria. Si se exige, presenta el certificado de cumplimiento de seguridad contra incendios firmado por un ingeniero licenciado o arquitecto registrado en Nueva York antes de emitir el permiso u ocupar las instalaciones nuevas o modificadas.",
    ["construction"],
  ],
  [
    "temporary-residence-health-hazard-closure",
    "Respect lodging public-health closure notices and appeal rights",
    "Respeta los avisos de cierre sanitario del alojamiento y los derechos de recurso",
    "Under 7-1.4, do not operate a facility ordered closed or use a portion placarded for a public-health hazard until cleared. Do not conceal, alter or remove a placard without authorization. The authority must afford an opportunity to be heard within 15 days after placarding; notify it when the hazard is corrected for inspection within two working days of notice. Only the authority's verification clears the placard. Under 7-1.3(d), permit denial, suspension or revocation has appeal rights, with temporary suspension possible for a hazard pending hearing.",
    "Según 7-1.4, no operes un establecimiento cuyo cierre se haya ordenado ni utilices una parte señalizada por peligro sanitario hasta que sea autorizada. No ocultes, alteres ni retires el aviso sin permiso. La autoridad debe ofrecer oportunidad de audiencia dentro de 15 días después de colocar el aviso; notifícala al reparar el peligro para que inspeccione dentro de dos días hábiles del aviso. Solo la verificación oficial permite retirar la señal. Según 7-1.3(d), existe derecho de recurso frente a denegación, suspensión o revocación, con posible suspensión temporal por peligro mientras se celebra la audiencia.",
    ["covered", "ancillary", "construction", "seasonal", "foodOnly"],
  ],
  [
    "temporary-residence-variance-waiver",
    "Request any lodging sanitation variance or waiver in writing",
    "Solicita por escrito cualquier excepción o dispensa sanitaria del alojamiento",
    "Under 7-1.6, request a variance in writing for an identified rule if immediate compliance presents practical hardship and public health remains protected; approval is discretionary for at most one year. A waiver for alternative arrangements must demonstrate equivalent health and safety protection and follows NYSDOH recommendation; it lasts until revoked or operator change. Follow all approval conditions, and do not assume approval before it is granted.",
    "Según 7-1.6, solicita por escrito una excepción de una norma identificada si el cumplimiento inmediato supone dificultades prácticas y se protege la salud pública; su aprobación es discrecional y por un máximo de un año. Una dispensa para medidas alternativas debe demostrar protección equivalente de salud y seguridad y seguir la recomendación de NYSDOH; dura hasta su revocación o cambio de operador. Cumple todas las condiciones y no supongas aprobación antes de obtenerla.",
    ["covered", "ancillary", "construction", "seasonal", "foodOnly"],
  ],
  [
    "temporary-residence-seasonal-water-startup",
    "Complete lodging water-system startup before seasonal occupancy",
    "Completa la puesta en marcha del sistema de agua antes de la ocupación estacional",
    "Under 7-1.9(b), at least 15 days before the yearly occupancy using a non-continuously used onsite potable-water system or a non-continuously used distribution system supplied by an offsite public system, arrange the required main disinfection, flushing, residual checks and bacteriological sampling from each source at representative points, using a NYSDOH-certified laboratory. Have the water system serviced by qualified personnel under the official requirements and obtain authorization for any alternative disinfection method.",
    "Según 7-1.9(b), al menos 15 días antes de la ocupación anual que utilice un sistema de agua potable propio de uso no continuo o una red de distribución de uso no continuo abastecida por un sistema público externo, organiza la desinfección de tuberías, purga, mediciones de residuales y muestreo bacteriológico exigidos de cada fuente en puntos representativos, utilizando un laboratorio certificado por NYSDOH. Encarga el servicio a personal cualificado conforme a requisitos oficiales y solicita autorización para cualquier método alternativo de desinfección.",
    ["seasonal"],
  ],
  [
    "temporary-residence-water-results",
    "Submit lodging water analysis and urgent positive results",
    "Presenta los análisis de agua del alojamiento y resultados positivos urgentes",
    "Under 7-1.9(b)(4), promptly report a positive total-coliform or E. coli result to the permit official no later than 24 hours after laboratory notification. Submit pre-operational water test reports before permit issuance and other required or ordered reports within 10 days after the end of a quarter in which samples were taken. The actual sampling/reporting dates depend on the water system and tests; confirm all applicable public-water obligations.",
    "Según 7-1.9(b)(4), notifica sin demora un resultado positivo para coliformes totales o E. coli a la autoridad emisora, en un máximo de 24 horas tras el aviso del laboratorio. Presenta los análisis preoperativos antes de emitir el permiso y otros informes exigidos u ordenados dentro de 10 días del final del trimestre en que se tomaron muestras. Las fechas reales de muestreo e informes dependen del sistema de agua y las pruebas; confirma todas las obligaciones de agua pública aplicables.",
    ["seasonal"],
  ],
] as const;
const fallback = [
  "temporary-residence-eligibility-check",
  "Check whether the New York temporary-residence health permit applies",
  "Comprueba si corresponde el permiso sanitario de residencia temporal de Nueva York",
  "Section 7-1.2 generally covers overnight facilities occupied by or maintained for at least 11 people. Exclusions include portions used as the same person's domicile for over 180 consecutive days (except worker housing); hotels/motels in a city of at least 125,000 with all public water and public sewer; single unaffiliated unit rented in its entirety for common group use; owner/family-occupied portions; under 60 cumulative hours in a year; specified care, school, shelter and hospice facilities; and Commissioner determinations. Children's camps, campgrounds, mass gatherings, migrant farmworker housing and mobile-home parks have separate rules. Confirm the actual occupancy, utilities, municipality and exclusions. A different local threshold may apply (Niagara County's current page states 10 or more and a 30-day application; state rules say 11 and 60). Do not infer coverage from NAICS. For a covered facility, allow the state's 60-day application period and confirm local timing.",
  "La sección 7-1.2 generalmente abarca instalaciones de pernoctación ocupadas por al menos 11 personas o mantenidas para ellas. Se excluyen las partes usadas como domicilio de las mismas personas por más de 180 días consecutivos (salvo alojamiento laboral); hoteles/moteles en ciudades de al menos 125.000 habitantes con toda el agua y alcantarillado públicos; unidad no afiliada alquilada en su totalidad para uso común de un grupo; partes ocupadas por dueño o familia; menos de 60 horas acumuladas al año; determinados centros de atención, escolares, albergues y hospicios; y determinaciones del Comisionado. Los campamentos infantiles, áreas de acampada, concentraciones masivas, alojamiento agrícola migrante y parques de casas móviles tienen normas separadas. Confirma la ocupación real, servicios públicos, municipio y exclusiones. Puede regir otro umbral local (la página actual de Niagara indica 10 o más y solicitud 30 días antes; la norma estatal dice 11 y 60). No infieras la cobertura del código NAICS. Para instalaciones cubiertas, prevé el plazo estatal de 60 días y confirma los plazos locales.",
] as const;
const titles = cases.map((r) => r[1]);
const p = (...roles: Role[]): BusinessProfile => ({
  state: "NY",
  city: "Albany",
  county: "Albany",
  entityType: "llc",
  isFormed: true,
  activities: roles.map((r) => tags[r]),
});
const get = (p: BusinessProfile) => evaluate(p, { asOf: "2026-12-31" });
const hits = (p: BusinessProfile) =>
  get(p).items.filter((i) => (titles as readonly string[]).includes(i.title));
it.each(cases)("localized role %s", (_id, title, st, d, sd, roles) => {
  const r = get(p(...roles));
  const items = r.items.filter((i) => i.title === title);
  expect(items).toHaveLength(1);
  expect(items[0]?.description).toBe(d);
  expect(items[0]?.state).toBe("NY");
  expect(items[0]?.jurisdiction).toBe("state");
  expect(items[0]?.reason).toBe(
    "The business reported a confirmed covered New York temporary residence role",
  );
  const item = localize(r, es).items.find((i) => i.id === items[0]?.id);
  expect(item?.title).toBe(st);
  expect(item?.description).toBe(sd);
});
it("does not claim every hotel needs the state permit; preserves conditional check", () => {
  const generic = { ...p(), naics: "721110" };
  const bigCity = { ...generic, city: "New York", county: "New York" };
  for (const profile of [generic, bigCity, { ...p(), activities: ["lodging"] }]) {
    expect(hits(profile)).toHaveLength(0);
    const r = get(profile);
    const a = r.items.find((i) => i.title === fallback[1]);
    expect(a?.kind).toBe("prompt");
    expect(a?.description).toBe(fallback[3]);
    const b = localize(r, es).items.find((i) => i.id === a?.id);
    expect(b?.title).toBe(fallback[2]);
    expect(b?.description).toBe(fallback[4]);
  }
  expect(get({ ...p("excluded"), naics: "721110" }).items.some((i) => i.title === fallback[1])).toBe(false);
  expect(get({ ...p("covered"), naics: "721110" }).items.some((i) => i.title === fallback[1])).toBe(false);
  expect(hits(p())).toHaveLength(0);
  expect(hits({ ...p("covered"), state: "NJ", city: "Newark", county: "Essex" })).toHaveLength(0);
  expect(
    hits({
      ...p("covered"),
      state: "NJ",
      city: "Newark",
      county: "Essex",
      multistate: [{ state: "NY", salesUsd: 100000 }],
    }),
  ).toHaveLength(0);
  expect(hits({ ...p(), naics: "722511" })).toHaveLength(0);
  for (const role of ["covered", "ancillary", "construction", "seasonal"] as const) {
    expect(
      hits(p(role))
        .map((i) => i.title)
        .sort(),
    ).toEqual(
      cases
        .filter((r) => (r[5] as readonly string[]).includes(role))
        .map((r) => r[1])
        .sort(),
    );
  }
});
it("all event-relative dates remain text, not fabricated calendar dates", () => {
  const profile = p("covered", "ancillary", "construction", "seasonal");
  const ids = new Set(hits(profile).map((i) => i.id));
  expect(ids.size).toBe(10);
  const cal = buildCalendar(profile, { from: "2026-12-31", to: "2030-12-31" }).events;
  expect(cal.filter((i) => ids.has(i.itemId))).toHaveLength(0);
  expect(toICS(cal)).not.toContain("Obtain a permit to operate a New York hotel, motel or cabin colony");
});

it("does not assert a duplicate generic food permit when the only food operation is confirmed included", () => {
  const title = "Obtain food service establishment / health permit";
  const ordinary = { ...p("ancillary"), industry: "restaurant" as const, foodService: true };
  expect(get(ordinary).items.some((i) => i.title === title)).toBe(true);
  const integrated = { ...p("foodOnly"), industry: "restaurant" as const, foodService: true };
  expect(get(integrated).items.some((i) => i.title === title)).toBe(false);
  expect(get(integrated).items.some((i) => i.title === cases[1][1])).toBe(true);
  expect(
    get(integrated).items.some((i) => i.title === "Ensure certified food protection manager on staff"),
  ).toBe(true);
  expect(
    get({ ...integrated, state: "NJ", city: "Newark", county: "Essex" }).items.some((i) => i.title === title),
  ).toBe(true);
});
