import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import sources from "../data/sources/CA.json";

const cases = [
  [
    "dublin",
    "Dublin",
    "Alameda",
    null,
    "Request Dublin’s written temporary certificate before early occupancy",
    "If you need to occupy part of a permitted project before completion, submit Dublin’s written request and pay the required fees. Get departmental inspections and approvals and a temporary occupancy agreement signed by the owner’s representative, contractor’s representative and building official or designee. Wait for the issued certificate.",
    "Solicite el certificado temporal por escrito antes de ocupar en Dublin",
    "Si necesita ocupar parte de una obra autorizada antes de terminarla, presente la solicitud escrita y pague las tarifas. Obtenga las inspecciones y aprobaciones de los departamentos y haga firmar el acuerdo al representante del propietario, al representante del contratista y al funcionario de edificación o su delegado. Espere a que se emita el certificado.",
    "https://www.dublin.ca.gov/DocumentView.aspx?DID=104",
  ],
  [
    "elkgrove",
    "Elk Grove",
    "Sacramento",
    null,
    "Get Elk Grove’s agency approvals before requesting temporary occupancy",
    "For early occupancy of part or all of a permitted project, obtain applicable agency and division approvals before submitting Elk Grove’s request. The city asks applicants to allow up to five business days for processing and typically grants 30 business days; follow the issued certificate’s actual expiration.",
    "Obtenga las aprobaciones antes de solicitar ocupación temporal en Elk Grove",
    "Para ocupar antes de plazo parte o toda una obra autorizada, obtenga las aprobaciones aplicables de los organismos y departamentos antes de presentar la solicitud. La ciudad pide prever hasta cinco días hábiles para tramitarla y suele conceder 30 días hábiles. Respete el vencimiento del certificado emitido.",
    "https://elkgrove.gov/sites/default/files/city-files/Departments/Building/building-forms-and-handouts/request-for-temporary-c-of-o.pdf",
  ],
  [
    "sanmateo",
    "San Mateo",
    "San Mateo",
    null,
    "Submit a project timetable for San Mateo temporary occupancy",
    "For early occupancy, submit San Mateo’s request with a separate project completion timetable and anticipated final inspection date. The city’s form limits a temporary certificate to 30 calendar days and directs applicants to post the completed form near the front entrance.",
    "Presente un calendario de obra para la ocupación temporal en San Mateo",
    "Para ocupar antes de la inspección final, adjunte a la solicitud un calendario separado con la fecha prevista de terminación e inspección final. El formulario municipal limita el certificado temporal a 30 días naturales e indica colocar el formulario completado cerca de la entrada principal.",
    "https://cityofsanmateo.org/DocumentCenter/View/46572/Certificate-of-Occupancy-and-Change-of-Use-Form",
  ],
  [
    "stockton",
    "Stockton",
    "San Joaquin",
    null,
    "Separate active construction for Stockton temporary occupancy",
    "For eligible partial occupancy, complete the Building and Fire walkthroughs and any applicable Public Works and county health inspections. Provide a plan with an approved physical barrier separating active construction, accessible access and exits that do not cross construction. Submit the city request and wait for approval.",
    "Separe la obra activa para la ocupación temporal en Stockton",
    "Para una ocupación parcial elegible, complete las inspecciones de Edificación y Bomberos y, cuando correspondan, de Obras Públicas y Salud del Condado. Presente un plano con una barrera física aprobada, acceso accesible y salidas que no crucen la obra. Presente la solicitud municipal y espere la aprobación.",
    "https://cms3.revize.com/revize/stockton/Documents/Business/Building%20%26%20Life%20Safety/Building%20Permits%20%26%20Inspections/BLDG-0076_REQUEST%20FOR%20TCO.pdf",
  ],
  [
    "irvine",
    "Irvine",
    "Orange",
    null,
    "Start Irvine’s temporary occupancy request with the assigned inspector",
    "For a permitted project seeking early occupancy, arrange an on-site meeting with the assigned building inspector. After the inspector assesses the site and starts the request, submit the provided forms through IrvineReady, including the declaration and agreement for a new request.",
    "Inicie la solicitud de ocupación temporal con el inspector de Irvine",
    "Para ocupar antes de terminar una obra autorizada, programe una reunión en el sitio con el inspector asignado. Después de que evalúe el lugar e inicie la solicitud, presente los formularios en IrvineReady, incluida la declaración y el acuerdo en una solicitud nueva.",
    "https://www.cityofirvine.gov/building-permits-and-inspections/apply-temporary-certificate-occupancy",
  ],
  [
    "sandiego",
    "San Diego",
    "San Diego",
    null,
    "Use San Diego’s temporary occupancy form before early use",
    "For eligible early use of a permitted building or part of it, submit Form DS-6004 and wait for Building Official approval. San Diego also treats bringing in combustible contents such as furniture as use; before the applicable certificate is issued, that requires specific authorization from the structural inspector.",
    "Use el formulario de San Diego antes de la ocupación temporal",
    "Para el uso anticipado elegible de un edificio autorizado o parte de él, presente el formulario DS-6004 y espere la aprobación de Edificación. San Diego también considera uso introducir materiales combustibles, como muebles; antes de emitirse el certificado aplicable, se requiere autorización específica del inspector estructural.",
    "https://www.sandiego.gov/development-services/forms-publications/information-bulletin/585",
  ],
  [
    "santaclarita",
    "Santa Clarita",
    "Los Angeles",
    null,
    "Coordinate Santa Clarita’s temporary occupancy review before opening",
    "If you need early occupancy of a permitted project, coordinate the request with the building inspector and get the Building Official’s approval. The city reviews the effect and duration of remaining work and how the site will stay safe and accessible. A separate fee applies; approval is not automatic.",
    "Coordine la revisión de ocupación temporal antes de abrir en Santa Clarita",
    "Si necesita ocupar una obra autorizada antes de terminarla, coordine la solicitud con el inspector y obtenga la aprobación del funcionario de Edificación. La ciudad revisa el efecto y la duración del trabajo pendiente y cómo se mantendrá el lugar seguro y accesible. Hay una tarifa separada y la aprobación no es automática.",
    "https://santaclarita.gov/building-safety/certificate-of-occupancy/",
  ],
  [
    "hayward",
    "Hayward",
    "Alameda",
    "temporary-certificate-of-occupancy",
    "Obtain a Hayward temporary certificate of occupancy when applicable",
    "If you need to use a site before permitted work is finished, obtain Hayward Fire Department approval before the city will consider temporary occupancy. Submit the city request and satisfy applicable planning, safety, access and agency conditions. The current request form states that an issued temporary approval is valid for 30 days from approval.",
    "Obtenga un certificado temporal de ocupación de Hayward cuando corresponda",
    "Si necesita usar el lugar antes de terminar una obra autorizada, obtenga la aprobación de Bomberos de Hayward antes de que la ciudad considere la ocupación temporal. Presente la solicitud y cumpla las condiciones aplicables de planeación, seguridad, acceso y otras entidades. El formulario vigente indica que la aprobación temporal dura 30 días desde su emisión.",
    "https://www.hayward-ca.gov/sites/default/files/documents/Temporary-Certificate-of-Occupancy-250305.pdf",
  ],
  [
    "sacramento",
    "Sacramento",
    "Sacramento",
    "commercial-certificate-of-occupancy",
    "Get Sacramento’s commercial occupancy certificate after final inspections",
    "For covered new commercial buildings, additions, remodels or changes in use, get Sacramento’s final certificate after the applicable permits pass final inspections and fees are paid. For early use, the separate city request asks for the exact rooms or floors; if renewing or extending it, explain the delay and give an estimated completion date. Get approval before using that phase.",
    "Obtenga el certificado de ocupación comercial de Sacramento tras las inspecciones finales",
    "Para edificios comerciales nuevos, ampliaciones, remodelaciones o cambios de uso cubiertos, obtenga el certificado final tras las inspecciones finales y el pago de tarifas. Para usar una fase antes, indique los cuartos o pisos exactos en la solicitud separada. Si la renueva o amplía, explique el retraso e indique la fecha estimada de terminación. Espere la aprobación.",
    "https://www.cityofsacramento.gov/content/dam/portal/cdd/Building/Forms/CDD-0173_Temporary-Certificate-of-Occupancy-Request.pdf",
  ],
  [
    "santarosa",
    "Santa Rosa",
    "Sonoma",
    null,
    "Pass Santa Rosa’s temporary occupancy inspection after agency approvals",
    "For eligible early use of a permitted project, list the relevant permit numbers and obtain applicable agency approvals and fee clearance. Under Santa Rosa’s September 2026 policy, the temporary approval is not valid until Building passes inspection 193 and verifies the approved occupancy plan is in place.",
    "Pase la inspección de ocupación temporal de Santa Rosa después de las aprobaciones",
    "Para el uso anticipado elegible, indique los permisos correspondientes y obtenga las aprobaciones aplicables y la autorización de tarifas. Según la política municipal de septiembre de 2026, la aprobación temporal solo es válida cuando Edificación aprueba la inspección 193 y verifica que se aplicó el plan autorizado.",
    "https://www.srcity.org/DocumentCenter/View/49602/Temporary-Occupancy-Application-and-Policy-Policy-3510-Eff-2026-09-10?bidId=",
  ],
] as const;

it.each(cases)(
  "checks the early occupancy pathway in %s",
  (slug, city, county, existing, title, description, esTitle, esDescription, source) => {
    const asOf = "2026-12-15";
    const p: BusinessProfile = {
      state: "CA",
      city,
      county,
      entityType: "llc",
      buildingUse: "commercial",
      projectTypes: ["alteration"],
    };
    const read = (profile: BusinessProfile) =>
      evaluate({ ...profile, isFormed: true }, { asOf }).items.find((x) => x.title === title);
    const item = read(p);
    expect(item).toMatchObject({ category: "permit", jurisdiction: "city", description });
    expect(sources[`${slug}-early-occupancy-267-source`]).toBe(source);
    expect(item?.url).toContain(source);
    expect(localizeText(item?.description ?? "", es)).toBe(esDescription);
    if (!existing) {
      expect(localizeText(item?.title ?? "", es)).toBe(esTitle);
      expect(read({ ...p, buildingUse: "residential" })).toBeUndefined();
      expect(read({ ...p, projectTypes: [] })).toBeUndefined();
      expect(read({ ...p, projectTypes: ["demolition"] })).toBeUndefined();
      expect(read({ ...p, inUnincorporatedArea: true })).toBeUndefined();
    }
    expect(
      planLaunch(p, { startDate: asOf }).steps.find((x) => x.item.title === title)?.item.description,
    ).toBe(description);
    expect(item?.nextDue).toBeUndefined();
    const cal = buildCalendar({ ...p, isFormed: true }, { from: asOf, to: "2028-01-01" });
    expect(cal.events.some((x) => x.title === title)).toBe(false);
    expect(toICS(cal.events)).not.toContain(title);
  },
);
