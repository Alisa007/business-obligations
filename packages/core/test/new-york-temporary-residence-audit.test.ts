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
  waterProject: "ny-part7-1-confirmed-water-project",
  waterChange: "ny-part7-1-confirmed-water-source-treatment-change",
  sewageProject: "ny-part7-1-confirmed-sewage-project",
  foodProject: "ny-part7-1-confirmed-food-project",
  aquaticProject: "ny-part7-1-confirmed-aquatic-project",
  guestRooms: "ny-part7-1-confirmed-guest-rooms",
  independentFood: "ny-part7-1-confirmed-independent-food-vendor",
  independentAquatic: "ny-part7-1-confirmed-independent-aquatic-operator",
} as const;
type Role = keyof typeof tags;
const cases = [
  [
    "temporary-residence-permit",
    "Obtain a permit to operate a New York hotel, motel or cabin colony",
    "Obtén un permiso para operar un hotel, motel o complejo de cabañas en Nueva York",
    "For a confirmed covered temporary residence under 10 NYCRR 7-1.2, apply on the department form to the permit official at least 60 days before starting operations, existing permit expiry, or changing name, owner or operator. DOH-3915 says 30 days; follow the stricter regulation and confirm local rules. New construction requires the local certificate of occupancy. Permit duration is at most three years, not transferable; it expires on operator change or specified expiry. Post it conspicuously and allow health inspection access. Apply anew before reopening after revocation.",
    "Para una residencia temporal cuya cobertura por 10 NYCRR 7-1.2 esté confirmada, presenta el formulario del departamento a la autoridad emisora al menos 60 días antes de iniciar operaciones, vencer el permiso o cambiar nombre, propietario u operador. DOH-3915 indica 30 días; sigue la norma más estricta y confirma las reglas locales. Las construcciones nuevas requieren el certificado local de ocupación. El permiso dura como máximo tres años, no es transferible y vence al cambiar de operador o en la fecha indicada. Exhibe el permiso visiblemente y permite el acceso para inspecciones sanitarias. Solicita uno nuevo antes de reabrir tras su revocación.",
    [
      "covered",
      "ancillary",
      "construction",
      "seasonal",
      "foodOnly",
      "waterProject",
      "waterChange",
      "sewageProject",
      "foodProject",
      "aquaticProject",
      "guestRooms",
    ],
  ],
  [
    "temporary-residence-integrated-permit",
    "Confirm included lodging food and recreational facilities",
    "Confirma las instalaciones de alimentación y recreación incluidas en el permiso de alojamiento",
    "Under 7-1.3(h), a swimming pool, bathing beach, recreational spray ground or food service establishment operated as part of a permitted temporary residence does not require a separate health permit under this Subpart; applicable operating standards and inspections still apply. A children's camp requires its own permit. Confirm the local health authority's integrated permit and any separately regulated or independent operation; do not assume all business licenses are waived. Sections 7-1.11(d) and 7-1.12(b) expressly require a separate permit for food or aquatic facilities operated by a different vendor or person.",
    "Según 7-1.3(h), una piscina, playa de baño, zona recreativa de agua pulverizada o establecimiento de alimentación que funcione como parte de una residencia temporal autorizada no requiere permiso sanitario separado conforme a esta subparte; siguen aplicándose las normas operativas e inspecciones pertinentes. Un campamento infantil requiere permiso propio. Confirma el permiso integrado con la autoridad sanitaria y toda actividad independiente o regulada por separado; no supongas que se eximen todas las licencias comerciales. Las secciones 7-1.11(d) y 7-1.12(b) exigen expresamente permiso separado para instalaciones de alimentación o acuáticas operadas por otro proveedor o persona.",
    ["ancillary", "foodOnly"],
  ],
  [
    "temporary-residence-manager",
    "Designate the responsible lodging facility manager",
    "Designa al responsable de las instalaciones de alojamiento",
    "Under 7-1.5(a)–(b), appoint an individual acceptable to the permit official to maintain the property and respond to life, safety and health matters. The person must be onsite or available whenever occupied or open for occupancy. Post their telephone number or other contact method where occupants can readily access it.",
    "Según 7-1.5(a)–(b), designa a una persona aceptada por la autoridad emisora para mantener la propiedad y responder a asuntos de vida, seguridad y salud. Debe estar presente o disponible siempre que el alojamiento esté ocupado o abierto a ocupación. Exhibe su número de teléfono u otro medio de contacto en un lugar fácilmente accesible para los huéspedes.",
    [
      "covered",
      "ancillary",
      "construction",
      "seasonal",
      "foodOnly",
      "waterProject",
      "waterChange",
      "sewageProject",
      "foodProject",
      "aquaticProject",
      "guestRooms",
    ],
  ],
  [
    "temporary-residence-health-incidents",
    "Report specified lodging incidents within 24 hours",
    "Notifica en 24 horas los incidentes de alojamiento especificados",
    "Under 7-1.5(c), notify the permit official within 24 hours after learning of covered aquatic-facility injuries or illnesses, suspected potable-water quantity or quality hazards, suspected food- or water-borne illness originating at the residence, carbon monoxide-related illness, or fires reported or called in to a fire or police department. Observe any additional shorter deadlines under other applicable laws. For an actual incident affecting onsite potable water quantity or quality, 7-1.9(h) specifies 24 hours from occurrence, so follow the earlier applicable clock.",
    "Según 7-1.5(c), notifica a la autoridad emisora en las 24 horas posteriores a conocer lesiones o enfermedades cubiertas en instalaciones acuáticas, presuntos problemas de cantidad o calidad del agua potable, presunta enfermedad alimentaria o hídrica originada en la residencia, enfermedad por monóxido de carbono o incendios notificados a bomberos o policía. Respeta otros plazos más breves que establezcan las leyes aplicables. Para un incidente real que afecte la cantidad o calidad del agua potable propia, 7-1.9(h) fija 24 horas desde la ocurrencia, por lo que cumple el plazo aplicable más temprano.",
    [
      "covered",
      "ancillary",
      "construction",
      "seasonal",
      "foodOnly",
      "waterProject",
      "waterChange",
      "sewageProject",
      "foodProject",
      "aquaticProject",
      "guestRooms",
    ],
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
    [
      "covered",
      "ancillary",
      "construction",
      "seasonal",
      "foodOnly",
      "waterProject",
      "waterChange",
      "sewageProject",
      "foodProject",
      "aquaticProject",
      "guestRooms",
    ],
  ],
  [
    "temporary-residence-variance-waiver",
    "Request any lodging sanitation variance or waiver in writing",
    "Solicita por escrito cualquier excepción o dispensa sanitaria del alojamiento",
    "Under 7-1.6, request a variance in writing for an identified rule if immediate compliance presents practical hardship and public health remains protected; approval is discretionary for at most one year. A waiver for alternative arrangements must demonstrate equivalent health and safety protection and follows NYSDOH recommendation; it lasts until revoked or operator change. Follow all approval conditions, and do not assume approval before it is granted.",
    "Según 7-1.6, solicita por escrito una excepción de una norma identificada si el cumplimiento inmediato supone dificultades prácticas y se protege la salud pública; su aprobación es discrecional y por un máximo de un año. Una dispensa para medidas alternativas debe demostrar protección equivalente de salud y seguridad y seguir la recomendación de NYSDOH; dura hasta su revocación o cambio de operador. Cumple todas las condiciones y no supongas aprobación antes de obtenerla.",
    [
      "covered",
      "ancillary",
      "construction",
      "seasonal",
      "foodOnly",
      "waterProject",
      "waterChange",
      "sewageProject",
      "foodProject",
      "aquaticProject",
      "guestRooms",
    ],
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
  [
    "temporary-residence-water-project",
    "Obtain lodging water-system approval before construction",
    "Obtén aprobación del sistema de agua del alojamiento antes de construir",
    "Under 7-1.9(c), submit plans for a new or modified potable-water source, distribution or treatment facilities to the permit official at least 60 days before construction. Do not commence new or modified distribution or treatment facilities until plans and specifications are approved; follow those approved plans. This is separate from the general lodging construction notice.",
    "Según 7-1.9(c), presenta a la autoridad emisora los planos de la fuente nueva o modificada de agua potable o de sus instalaciones de distribución o tratamiento al menos 60 días antes de construir. No inicies instalaciones nuevas o modificadas de distribución o tratamiento hasta que se aprueben los planos y especificaciones; sigue los planos aprobados. Es independiente del aviso general de construcción del alojamiento.",
    ["waterProject"],
  ],
  [
    "temporary-residence-potable-water",
    "Provide sufficient safe potable water at the lodging facility",
    "Proporciona suficiente agua potable segura en el alojamiento",
    "Under 7-1.9(a), (d) and (f), water for all plumbing fixtures must meet applicable Subpart 5-1 standards; a small onsite system not classified as a public water system follows non-community standards. Hot or tempered and cold potable running water must be accessible; conspicuously label nonpotable supplies. Minimum adequate quantity is 50 gallons/person/day or more depending on amenities unless a NY-licensed engineer or architect justifies a different amount in writing and the official accepts it. Maintain at least 20 psi at peak demand throughout the distribution system.",
    "Según 7-1.9(a), (d) y (f), el agua de todos los aparatos sanitarios debe cumplir las normas de la Subparte 5-1 aplicables; un sistema propio pequeño no clasificado como sistema público cumple las normas de sistema no comunitario. Debe haber agua corriente potable caliente o templada y fría accesible; identifica claramente las fuentes no potables. La cantidad adecuada mínima es 50 galones por persona al día o más según las instalaciones, salvo justificación escrita de otra cantidad por un ingeniero o arquitecto autorizado en Nueva York y aceptada por la autoridad. Mantén al menos 20 psi en demanda máxima en toda la red.",
    [
      "covered",
      "ancillary",
      "foodOnly",
      "construction",
      "seasonal",
      "waterProject",
      "waterChange",
      "sewageProject",
      "foodProject",
      "aquaticProject",
      "guestRooms",
    ],
  ],
  [
    "temporary-residence-water-backflow",
    "Prevent potable-water cross-connections and backflow",
    "Evita interconexiones y reflujo en el agua potable",
    "Section 7-1.9(e) prohibits physical connections between potable and nonpotable supplies. Install and maintain adequate protection for fixtures, installations or equipment susceptible to back-siphonage so they cannot contaminate the potable system. Verify the applicable device requirements with the health official; do not invent a universal testing interval.",
    "La sección 7-1.9(e) prohíbe conexiones físicas entre las fuentes de agua potable y no potable. Instala y mantiene protección adecuada en aparatos, instalaciones o equipos susceptibles de retrosifonaje para evitar contaminar el agua potable. Confirma los requisitos aplicables de dispositivos con la autoridad sanitaria; no supongas un intervalo universal de pruebas.",
    [
      "covered",
      "ancillary",
      "foodOnly",
      "construction",
      "seasonal",
      "waterProject",
      "waterChange",
      "sewageProject",
      "foodProject",
      "aquaticProject",
      "guestRooms",
    ],
  ],
  [
    "temporary-residence-water-source-treatment-change",
    "Obtain prior approval before changing a lodging water source or treatment",
    "Obtén aprobación previa antes de cambiar la fuente o tratamiento del agua del alojamiento",
    "Under 7-1.9(h), do not make temporary or permanent changes to the source or treatment method of a potable supply until the permit official approves them. Maintain adequate potable water throughout operations. An incident or condition affecting the onsite potable supply's quality or quantity must be reported within 24 hours of occurrence (separate from the notification-based general health incident rule); coordinate the earliest applicable deadline.",
    "Según 7-1.9(h), no hagas cambios temporales ni permanentes de la fuente o del método de tratamiento de agua potable sin aprobación de la autoridad emisora. Mantén agua potable suficiente durante toda la operación. Un incidente o condición que afecte la calidad o cantidad de la fuente potable propia debe notificarse dentro de 24 horas de su ocurrencia (independiente de la regla general de incidentes desde que se tiene noticia); cumple el plazo aplicable más temprano.",
    ["waterChange"],
  ],
  [
    "temporary-residence-sewage-project",
    "Obtain sewage treatment approval before lodging construction",
    "Obtén aprobación de tratamiento de aguas residuales antes de construir en el alojamiento",
    "Under 7-1.10, submit plans for new or modified sewage treatment facilities at least 60 days before construction. Obtain all applicable permit-official and/or DEC approvals before beginning work and build according to the approved plans. Provide and maintain satisfactory sewage treatment and disposal; inadequately treated sewage may not be discharged onto the ground surface.",
    "Según 7-1.10, presenta los planos de instalaciones nuevas o modificadas de tratamiento de aguas residuales al menos 60 días antes de construir. Obtén todas las aprobaciones aplicables de la autoridad emisora y/o DEC antes de iniciar las obras y construye según los planos aprobados. Proporciona y mantiene tratamiento y eliminación adecuados; no se pueden descargar aguas residuales insuficientemente tratadas a la superficie del suelo.",
    ["sewageProject"],
  ],
  [
    "temporary-residence-food-project",
    "Submit lodging food-facility plans and obtain approval",
    "Presenta los planos de instalaciones alimentarias del alojamiento y obtén aprobación",
    "Under 7-1.11(a), submit plans for new or modified food service facilities at least 60 days before construction. The permit official must approve kitchens, dining areas and equipment serving food to the public, including guests; construct, maintain and operate them under applicable Part 14 standards. An included food operation's permit exception does not waive these approvals or standards.",
    "Según 7-1.11(a), presenta los planos de instalaciones alimentarias nuevas o modificadas al menos 60 días antes de construir. La autoridad emisora debe aprobar cocinas, comedores y equipos que sirvan alimentos al público, incluidos huéspedes; constrúyelos, mantenlos y opéralos según las normas aplicables de la Parte 14. La excepción de permiso para alimentación incluida no exime de estas aprobaciones ni normas.",
    ["foodProject"],
  ],
  [
    "temporary-residence-independent-food-vendor",
    "Obtain a separate food permit as an independent lodging vendor",
    "Obtén un permiso alimentario separado como proveedor independiente del alojamiento",
    "Under 7-1.11(d), food service operated by a vendor other than the temporary residence operator requires its own Part 14 operating permit. Do not rely on the lodging permit's exception for included operator-run amenities. Confirm the local health department's application, review and inspection requirements.",
    "Según 7-1.11(d), el servicio alimentario operado por un proveedor distinto del operador de la residencia temporal requiere permiso de funcionamiento propio conforme a la Parte 14. No te ampares en la excepción del permiso de alojamiento para servicios incluidos gestionados por el operador. Confirma la solicitud, revisión e inspecciones con el departamento sanitario local.",
    ["independentFood"],
  ],
  [
    "temporary-residence-aquatic-project",
    "Obtain lodging pool, bathing beach or spray-ground plan approval",
    "Obtén aprobación de planos para piscina, playa o zona acuática del alojamiento",
    "Under 7-1.12(a), submit plans for a new or modified aquatic facility at least 60 days before construction. A pool, bathing beach or recreational aquatic spray ground operated as part of the residence for occupants, guests, invitees or employees requires health-official approval and applicable Part 6 construction, maintenance and operations. The included permit exception does not waive approval.",
    "Según 7-1.12(a), presenta planos de instalaciones acuáticas nuevas o modificadas al menos 60 días antes de construir. Una piscina, playa de baño o zona recreativa de agua pulverizada gestionada como parte de la residencia para ocupantes, huéspedes, invitados o empleados requiere aprobación sanitaria y construcción, mantenimiento y funcionamiento conforme a la Parte 6 aplicable. La excepción de permiso incluido no exime de aprobación.",
    ["aquaticProject"],
  ],
  [
    "temporary-residence-independent-aquatic-operator",
    "Obtain a separate aquatic-facility permit as an independent operator",
    "Obtén un permiso separado de instalaciones acuáticas como operador independiente",
    "Under 7-1.12(b), an aquatic facility operated by someone other than the temporary residence operator must have a separate Part 6 operating permit. Confirm the local health department's application and inspection and maintain compliance with applicable Part 6 standards; the residence's permit does not cover independent operations.",
    "Según 7-1.12(b), una instalación acuática operada por una persona distinta del operador de la residencia temporal debe tener permiso de funcionamiento separado conforme a la Parte 6. Confirma solicitud e inspección con el departamento sanitario local y cumple las normas aplicables de la Parte 6; el permiso de la residencia no cubre operaciones independientes.",
    ["independentAquatic"],
  ],
  [
    "temporary-residence-guest-linen",
    "Provide clean guest-room linens and replace them at least weekly",
    "Proporciona ropa de cama limpia y cámbiala al menos semanalmente",
    "Under 7-1.18, each guest room must have an adequate supply of clean towels, sheets and pillowcases that are replaced regularly with no more than one week between changes, except for facilities where housekeeping is the occupant's responsibility. Confirm the applicable housekeeping arrangement; do not assume guests are responsible merely because they stay a long time.",
    "Según 7-1.18, cada habitación debe contar con suficientes toallas, sábanas y fundas de almohadas limpias, cambiadas regularmente con no más de una semana entre cambios, salvo instalaciones donde la limpieza corresponda al ocupante. Confirma la modalidad aplicable; no supongas que los huéspedes son responsables solo por una estancia larga.",
    ["guestRooms"],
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
  const profile = p(
    "covered",
    "ancillary",
    "construction",
    "seasonal",
    "waterProject",
    "waterChange",
    "sewageProject",
    "foodProject",
    "aquaticProject",
    "guestRooms",
    "independentFood",
    "independentAquatic",
  );
  const ids = new Set(hits(profile).map((i) => i.id));
  expect(ids.size).toBe(20);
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

it("does not assign the lodging operator permit to separate third party vendors", () => {
  const food = p("independentFood");
  const aquatic = p("independentAquatic");
  expect(hits(food).map((i) => i.title)).toEqual([
    "Obtain a separate food permit as an independent lodging vendor",
  ]);
  expect(hits(aquatic).map((i) => i.title)).toEqual([
    "Obtain a separate aquatic-facility permit as an independent operator",
  ]);
  const restaurant = { ...food, industry: "restaurant" as const, foodService: true };
  expect(
    get(restaurant).items.some((i) => i.title === "Obtain food service establishment / health permit"),
  ).toBe(false);
  expect(
    get(restaurant).items.some((i) => i.title === "Ensure certified food protection manager on staff"),
  ).toBe(true);
  expect(
    get(restaurant).items.some(
      (i) => i.title === "Obtain a separate food permit as an independent lodging vendor",
    ),
  ).toBe(true);
});
