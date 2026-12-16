import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const rows = [
  [
    "oakland",
    "Oakland",
    "Alameda",
    null,
    "Check Oakland’s limited eligibility for temporary occupancy",
    "Oakland offers temporary occupancy for ground-up construction, new units or an eligible change of occupancy, not for an ordinary addition, remodel, alteration or tenant improvement. For an eligible project, submit the temporary occupancy and utility disconnect sections, obtain applicable department signatures, and wait for approval. Paying the fee does not authorize occupancy.",
    "Verifique si la ocupación temporal en Oakland corresponde a su obra",
    "Oakland ofrece ocupación temporal para construcción nueva, nuevas unidades o un cambio de ocupación elegible, no para una ampliación, remodelación, alteración o mejora ordinaria. Si la obra reúne los requisitos, presente las secciones de ocupación temporal y desconexión de servicios, obtenga las firmas aplicables y espere la aprobación. Pagar la tarifa no autoriza ocupar el lugar.",
    [
      "https://www.oaklandca.gov/Planning-Building/Building-Construction-Permits-Inspections/Building-Permits/Apply-for-a-Temporary-Certificate-of-Occupancy-TCO",
    ],
  ],
  [
    "concord",
    "Concord",
    "Contra Costa",
    null,
    "Get Concord’s permit card signed before occupying early",
    "Concord does not issue a separate temporary certificate of occupancy. For eligible early use, obtain applicable written agency clearances and complete required safety and access work. The assigned building inspector decides whether to grant early occupancy and records approval in the designated field on the permit card.",
    "Obtenga la firma en la tarjeta del permiso antes de ocupar en Concord",
    "Concord no emite un certificado temporal separado. Para un uso anticipado elegible, obtenga por escrito las autorizaciones correspondientes y termine los trabajos de seguridad y acceso. El inspector asignado decide si permite la ocupación anticipada y la registra en el campo correspondiente de la tarjeta del permiso.",
    ["https://www.cityofconcord.org/DocumentCenter/View/290/Temporary-Certificate-of-Occupancy-Policy-PDF"],
  ],
  [
    "san-francisco",
    "San Francisco",
    "San Francisco",
    null,
    "Get written inspection approval for San Francisco temporary occupancy",
    "If only eligible incidental work remains and you need early occupancy, get written approval from your San Francisco building inspector. Submit the city’s forms and a letter explaining the planned use, remaining work and requested duration. Your building permit must remain valid throughout the period requested.",
    "Obtenga la aprobación escrita para la ocupación temporal en San Francisco",
    "Si solo quedan trabajos secundarios elegibles y necesita ocupar antes, obtenga la aprobación escrita del inspector de San Francisco. Presente los formularios municipales y una carta con el uso previsto, el trabajo pendiente y la duración solicitada. El permiso de obra debe seguir vigente durante todo el período solicitado.",
    ["https://www.sf.gov/file/temporary-certificate-occupancy-tco-information-sheet"],
  ],
  [
    "carlsbad",
    "Carlsbad",
    "San Diego",
    null,
    "Keep the public out under Carlsbad temporary occupancy approval",
    "Carlsbad’s temporary certificate is for eligible owner or tenant use, not public access. Submit city form B-17 and include the phasing plan if only part of the building will be used. Follow the expiration on the issued certificate, which cannot exceed 180 days, and obtain final occupancy approval before opening to the public.",
    "No permita el acceso del público con ocupación temporal en Carlsbad",
    "El certificado temporal de Carlsbad permite usos elegibles del propietario o arrendatario, no el acceso público. Presente el formulario B-17 y adjunte el plano de fases si usará solo parte del edificio. Respete el vencimiento indicado, que no puede superar 180 días, y obtenga la aprobación definitiva antes de abrir al público.",
    [
      "https://www.carlsbadca.gov/home/showpublisheddocument/19946/638750502987230000",
      "https://ecode360.com/44008607",
    ],
  ],
  [
    "anaheim",
    "Anaheim",
    "Orange",
    null,
    "Check whether Anaheim needs a new occupancy certificate",
    "An existing Anaheim certificate stays in effect when a new business takes over the same space with the same use and no changes requiring a building permit. If permitted work changes the use or the area, the city issues a new certificate after final inspections. For eligible early use, work with the inspector and obtain a separately approved temporary certificate before occupying.",
    "Verifique si necesita un certificado de ocupación nuevo en Anaheim",
    "El certificado vigente sigue en efecto cuando otro negocio ocupa el mismo local con el mismo uso y sin cambios que requieran permiso de obra. Si una obra autorizada cambia el uso o el área, la ciudad emite un certificado nuevo tras las inspecciones finales. Para un uso anticipado elegible, coordine con el inspector y obtenga el certificado temporal antes de ocupar.",
    ["https://www.anaheim.net/6019/Certificates-of-Occupancy-TCOs"],
  ],
  [
    "burbank",
    "Burbank",
    "Los Angeles",
    "certificate-of-occupancy",
    "Obtain a Burbank certificate of occupancy when required",
    "Burbank issues occupancy certificates after applicable inspection and permit conditions are met. If you need an early temporary certificate, identify the use, such as stocking or training, and describe any partial area in the city application. Wait for the issued approval and follow its stated use and expiration; renew before expiration if continued temporary use is approved.",
    "Obtenga un certificado de ocupación de Burbank cuando corresponda",
    "Burbank emite certificados tras cumplir las inspecciones y condiciones correspondientes. Si necesita un certificado temporal, indique el uso, como surtido o capacitación, y describa el área si solo ocupará una parte. Espere la autorización y respete el uso y la fecha de vencimiento indicados; renueve antes de vencer si la ciudad autoriza continuar.",
    [
      "https://www.burbankca.gov/documents/173607/474800/20210107%2BApplication%2BTEMP%2BCOO.pdf/02bd0a57-7de8-847f-5ef2-cddf60544bf1",
    ],
  ],
  [
    "fullerton",
    "Fullerton",
    "Orange",
    null,
    "Get Fullerton’s written clearances for temporary occupancy",
    "For early use of a permitted project, arrange the city temporary occupancy inspection. Obtain written approvals from applicable agencies that have not yet granted their final approvals, including Orange County Health when required, then submit the formal request through EasyDev or in person. Use the space only as the Building Official authorizes.",
    "Obtenga las autorizaciones escritas para la ocupación temporal en Fullerton",
    "Para ocupar antes de terminar una obra autorizada, programe la inspección de ocupación temporal. Obtenga las autorizaciones escritas de las entidades aplicables que aún no hayan aprobado la obra, incluida Salud del Condado de Orange cuando corresponda. Presente la solicitud formal en EasyDev o en persona y use solo lo que autorice Edificación.",
    ["https://www.cityoffullerton.com/home/showpublisheddocument/10395/638941553314770000"],
  ],
  [
    "fremont",
    "Fremont",
    "Alameda",
    null,
    "Track Fremont’s final inspection after temporary occupancy approval",
    "Fremont’s current BSD-145 temporary occupancy form requires the Building Official’s approval. It conditions approval on getting the final inspection approved within 30 days. If no final certificate is granted within that period, vacate the space and disconnect utilities that were only temporarily cleared. Use the date on the actual approval, not the application date.",
    "Controle la inspección final tras la ocupación temporal en Fremont",
    "El formulario vigente BSD-145 requiere la aprobación del funcionario de Edificación. La aprobación exige completar la inspección final dentro de 30 días. Si no obtiene el certificado definitivo en ese plazo, desocupe el lugar y desconecte los servicios autorizados temporalmente. Cuente desde la aprobación real, no desde la solicitud.",
    ["https://www.fremont.gov/home/showpublisheddocument/8031/639155767162630000"],
  ],
  [
    "vista",
    "Vista",
    "San Diego",
    null,
    "Do not treat Vista’s utility testing release as occupancy approval",
    "If you request early use of part of a Vista commercial or industrial project, choose the temporary occupancy route on the city’s Utility Services Release application and identify the area to be occupied. A release just to test equipment or systems does not authorize occupation, stocking or furnishing.",
    "No confunda la autorización para probar servicios con la de ocupar en Vista",
    "Si solicita usar antes parte de una obra comercial o industrial en Vista, elija la opción de ocupación temporal en la solicitud de conexión de servicios e identifique el área que ocupará. Una autorización solo para probar equipos o sistemas no permite ocupar, surtir ni amueblar el lugar.",
    ["https://www.vista.gov/home/showpublisheddocument/314/635587392617470000"],
  ],
  [
    "berkeley",
    "Berkeley",
    "Alameda",
    null,
    "Check Berkeley HARD HATS standards for large private projects",
    "For covered Berkeley private construction, alteration or demolition of at least 50,000 square feet, check HARD HATS apprenticeship and health spending rules. Check the contractor or subcontractor threshold of more than 0.5% of project cost and any applicable agreement exception. For covered hours, the city lists $5.07 for an eligible plan or HSA or $7.61 in cash in 2026, changing to $5.60 or $8.40 on January 1, 2027. This is not the general minimum wage.",
    "Verifique las normas HARD HATS para obras privadas grandes en Berkeley",
    "Para construcción, alteración o demolición privada cubierta de al menos 50.000 pies cuadrados, consulte las reglas HARD HATS de aprendizaje y aportes de salud. Verifique el umbral de más del 0,5 % del costo de la obra para contratistas y subcontratistas y las excepciones por convenios. Por hora cubierta, la ciudad indica $5,07 para un plan elegible o HSA o $7,61 en efectivo en 2026; desde el 1 de enero de 2027, $5,60 o $8,40. No es el salario mínimo general.",
    [
      "https://berkeleyca.gov/doing-business/operating-berkeley/employer-requirements/workforce-standards-and-enforcement",
      "https://berkeley.municipal.codes/BMC/13.107",
      "https://berkeleyca.gov/sites/default/files/2026-03/HARD%20HATS_Healthcare%20Expenditure%20Rate%20Notice_2026.pdf",
      "https://berkeleyca.gov/sites/default/files/HARD%20HATS%20Healthcare%20Expenditure%20Rate%20Notice%202027.pdf",
    ],
  ],
] as const;
it.each(rows)(
  "checks the project pathway in %s",
  (slug, city, county, existing, title, description, esTitle, esDescription, sources) => {
    const asOf = "2026-12-15";
    const p: BusinessProfile = {
      state: "CA",
      city,
      county,
      entityType: "llc",
      buildingUse: "commercial",
      projectTypes:
        slug === "oakland"
          ? ["new_construction"]
          : slug === "berkeley"
            ? ["demolition"]
            : slug === "anaheim"
              ? []
              : ["alteration"],
    };
    const read = (profile: BusinessProfile) =>
      evaluate({ ...profile, isFormed: true }, { asOf }).items.find((x) => x.title === title);
    const item = read(p);
    expect(item).toMatchObject({
      description,
      category: slug === "berkeley" ? "payment" : "permit",
      jurisdiction: "city",
    });
    for (const url of sources) {
      expect(item?.url).toContain(url);
    }
    expect(localizeText(item?.description ?? "", es)).toBe(esDescription);
    if (!existing) {
      expect(localizeText(item?.title ?? "", es)).toBe(esTitle);
      expect(read({ ...p, inUnincorporatedArea: true })).toBeUndefined();
      if (slug !== "berkeley") {
        expect(read({ ...p, buildingUse: "residential" })).toBeUndefined();
      }
      if (slug !== "anaheim") {
        expect(read({ ...p, projectTypes: [] })).toBeUndefined();
      }
      if (slug === "oakland") {
        expect(read({ ...p, projectTypes: ["alteration"] })).toBeUndefined();
        expect(read({ ...p, projectTypes: ["addition"] })).toBeUndefined();
      }
      if (slug === "berkeley") {
        expect(read({ ...p, buildingUse: "residential" })?.title).toBe(title);
      } else if (slug !== "anaheim") {
        expect(read({ ...p, projectTypes: ["demolition"] })).toBeUndefined();
      }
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
