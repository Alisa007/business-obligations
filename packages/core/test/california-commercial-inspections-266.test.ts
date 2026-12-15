import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const cases = [
  [
    "Selma",
    "Fresno",
    "Complete Selma’s new commercial business clearances",
    "For a new business at a commercial Selma site, use the city’s business licensing process. Before license issuance, satisfy applicable zoning, building and fire requirements and any required Selma Police or Fresno County health and environmental clearance. Submitting the application is not authorization to open.",
    "Para un negocio nuevo en un local comercial de Selma, use el trámite de licencia municipal. Antes de que se emita, cumpla con las reglas aplicables de zonificación, edificación y bomberos y con las autorizaciones exigidas de policía o del condado de Fresno. Presentar la solicitud no autoriza la apertura.",
    "https://www.cityofselma.com/business/business_licenses.php",
    "once",
    null,
    "filing",
  ],
  [
    "La Habra",
    "Orange",
    "Check La Habra’s annual fire inspection for business premises",
    "La Habra’s fire program describes an annual inspection as part of business licensing, performed by Los Angeles County Fire on behalf of the city. Check the applicable inspection and separate activity-specific permit or fee. Do not treat the business license renewal as completing the fire inspection.",
    "El programa de La Habra contempla una inspección anual vinculada a la licencia comercial, realizada por Bomberos del Condado de Los Ángeles en nombre de la ciudad. Consulte la inspección aplicable y cualquier permiso o tarifa según la actividad. Renovar la licencia no completa la inspección.",
    "https://lahabraca.gov/219/City-Fire-Inspection-Permit-Program",
    "ongoing",
    null,
    "permit",
  ],
  [
    "Benicia",
    "Solano",
    "Get final occupancy before opening a Benicia project to the public",
    "For commercial or industrial construction, Benicia considers temporary occupancy case by case, typically only for stocking and staff training. No life safety or accessibility corrections may remain. Final occupancy is required for public use. The city advises planning final inspections at least ten working days before opening.",
    "Para construcción comercial o industrial, Benicia evalúa la ocupación temporal caso por caso, normalmente solo para surtir el local o capacitar al personal. No pueden quedar correcciones de seguridad o accesibilidad. El uso público requiere ocupación definitiva. La ciudad aconseja programar las inspecciones finales al menos diez días hábiles antes de abrir.",
    "https://www.ci.benicia.ca.us/tco",
    "per_event",
    "new_construction",
    "permit",
  ],
  [
    "Moorpark",
    "Ventura",
    "Obtain Moorpark’s occupancy zoning clearance before business registration",
    "A new business or new business location in Moorpark needs a zoning clearance for occupancy. For commercial tenant improvements, the city allows one zoning clearance to include both the occupancy and the improvements. Obtain the applicable approvals before issuance of the separate business registration.",
    "Un negocio nuevo o un local nuevo en Moorpark requiere autorización de zonificación para ocupación. En mejoras de un local comercial arrendado, una misma autorización puede incluir la ocupación y las mejoras. Obtenga las aprobaciones aplicables antes de que se emita el registro comercial separado.",
    "https://moorparkca.gov/DocumentCenter/View/4368/Business-Registration-Application-",
    "once",
    null,
    "permit",
  ],
  [
    "Rancho Santa Margarita",
    "Orange",
    "Review applicable local licenses and permits in Rancho Santa Margarita",
    "Rancho Santa Margarita uses a Certificate of Use and Occupancy for businesses in nonresidential zoning districts, not a general business license. Apply for a new certificate if the business address, name or ownership changes, even if the approved use is unchanged and no tenant improvements are planned. Follow the current application packet for Planning approval and the inspection.",
    "Rancho Santa Margarita usa un Certificado de Uso y Ocupación para negocios en zonas no residenciales, no una licencia comercial general. Solicite un certificado nuevo si cambia la dirección, el nombre o el propietario, aunque el uso aprobado no cambie ni se planeen obras. Siga el expediente vigente para la aprobación de Planeación y la inspección.",
    "https://www.cityofrsm.org/DocumentCenter/View/8585/Business-Registration-and-Certificate-of-Use-and-Occupancy-Packet-EFFECTIVE-JULY-1-2025",
    "replace",
    null,
    "license",
  ],
  [
    "La Palma",
    "Orange",
    "Attach La Palma’s commercial site layout and operating plan",
    "When the business has a commercial or industrial office inside La Palma, use the city’s commercial/industrial application in OpenGov. Upload the premises layout, operating plan and applicable licenses. The city uses a separate route without the local layout and operating plan for out-of-town professional service offices.",
    "Si la empresa tiene oficina comercial o industrial en La Palma, use la solicitud comercial e industrial de la ciudad en OpenGov. Adjunte el plano, el plan operativo y las licencias aplicables. Las oficinas profesionales de fuera de la ciudad siguen un trámite distinto sin esos documentos del local.",
    "https://www.lapalmaca.gov/288/Business-Licenses",
    "once",
    null,
    "filing",
  ],
  [
    "Chino Hills",
    "San Bernardino",
    "Finish Chino Hills tenant-improvement inspections before occupancy",
    "For covered work at a commercial site, take the city’s approved land use clearance into the tenant-improvement permitting process. Complete inspections for all applicable permits, including separate agency permits where required. Building and Safety issues the Certificate of Occupancy; a business license application is not a substitute.",
    "Para obras cubiertas, use la autorización de uso de suelo aprobada en el trámite de mejoras del local. Complete las inspecciones de los permisos aplicables, incluso los de otras entidades cuando correspondan. Edificación y Seguridad emite el certificado de ocupación; solicitar la licencia comercial no lo sustituye.",
    "https://www.chinohills.org/DocumentCenter/View/25972/Step-by-Step-Opening-a-Business",
    "per_event",
    "new_construction",
    "permit",
  ],
  [
    "Madera",
    "Madera",
    "Schedule Madera’s furnished-site fire review before code-enforcement inspection",
    "For covered local commercial premises, Madera’s application instructions call for an appointment with the site furnished and ready for business, including shared offices. Schedule the code-enforcement inspection after the fire inspection. Applicable Planning and Building reviews are separate; paying the application fee does not issue the license.",
    "Para locales comerciales cubiertos, las instrucciones de Madera piden cita con el local amueblado y listo para operar, incluso en oficinas compartidas. Programe la revisión de cumplimiento después de la inspección de incendios. Las revisiones de Planeación y Edificación aplicables son independientes; pagar la solicitud no emite la licencia.",
    "https://www.madera.gov/media/t3wphqhj/bl-app-in-town.pdf",
    "once",
    null,
    "permit",
  ],
  [
    "Tracy",
    "San Joaquin",
    "Wait for Tracy’s issued temporary occupancy certificate, not an inspection signature",
    "For eligible unfinished permitted work, request a written Temporary Certificate of Occupancy. Obtain the applicable departmental approvals and submit the owner- and contractor-signed request for each permit. A shell permit is ineligible, and an on-site inspector’s signature does not authorize occupancy; wait for issuance and schedule follow-up before expiration.",
    "Para obras autorizadas sin terminar que sean elegibles, solicite el certificado temporal por escrito. Obtenga las aprobaciones correspondientes y presente por cada permiso una solicitud firmada por el propietario y el contratista. Un permiso para obra en bruto no es elegible. La firma del inspector no autoriza la ocupación: espere el certificado y programe el seguimiento antes del vencimiento.",
    "https://www.cityoftracy.org/files/assets/city/v/1/ced/documents/building-safety/tco-instructions.pdf",
    "per_event",
    "new_construction",
    "permit",
  ],
  [
    "Kerman",
    "Fresno",
    "Complete Kerman’s commercial-site fire clearance and walkthrough",
    "For an in-city commercial location, submit Kerman’s planning operational statement, floor plan and business license application. Follow the application’s next steps for North Central Fire clearance and the city Building Division walkthrough permit. Obtain any applicable county health clearance separately.",
    "Para un local comercial dentro de la ciudad, presente la declaración de funcionamiento, el plano y la solicitud de licencia. Siga las instrucciones posteriores para la autorización de Bomberos de North Central y el permiso de recorrido de Edificación. Obtenga aparte toda autorización sanitaria del condado que corresponda.",
    "https://www.cityofkerman.net/DocumentCenter/View/1751",
    "once",
    null,
    "permit",
  ],
] as const;

it.each(cases)(
  "checks applicable premises requirements in %s",
  (city, county, title, description, spanish, source, mode, projectType, category) => {
    const asOf = "2026-12-15";
    const p: BusinessProfile = {
      state: "CA",
      city,
      county,
      entityType: "llc",
      buildingUse: "commercial",
      ...(projectType ? { projectTypes: [projectType] } : {}),
    };
    const read = (profile: BusinessProfile) =>
      evaluate({ ...profile, isFormed: true }, { asOf }).items.find((x) => x.title === title);
    const item = read(p);
    expect(item).toMatchObject({ description, jurisdiction: "city", category });
    expect(item?.url).toContain(source);
    expect(localizeText(item?.description ?? "", es)).toBe(spanish);
    if (mode !== "replace") {
      expect(localizeText(item?.title ?? "", es)).not.toBe(title);
      expect(read({ ...p, buildingUse: "residential" })).toBeUndefined();
      expect(read({ ...p, inUnincorporatedArea: true })).toBeUndefined();
      if (projectType) {
        expect(read({ ...p, projectTypes: [] })).toBeUndefined();
      }
    }
    expect(planLaunch(p, { startDate: asOf }).steps.some((x) => x.item.title === title)).toBe(true);
    expect(item?.nextDue).toBeUndefined();
    expect(buildCalendar(p, { from: asOf, to: "2028-01-01" }).events.some((x) => x.title === title)).toBe(
      false,
    );
  },
);
