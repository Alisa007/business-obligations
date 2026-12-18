import { buildCalendar, evaluate, localizeText, planLaunch, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import { describe, expect, it } from "vitest";

{
  const rows = [
    [
      "San Jose",
      "Santa Clara",
      "Use San José’s nonresidential temporary occupancy request",
      "Attempt all required final inspections before applying; they need not all pass before you request temporary occupancy. Send a letter with the permit and inspection status, copies of the inspection cards and permits, and a safety and accessibility plan if occupancy will be phased.",
      "Solicite ocupación temporal para un proyecto no residencial en San José",
      "Intente todas las inspecciones finales exigidas antes de solicitar, aunque aún no todas estén aprobadas. Presente una carta con el estado de permisos e inspecciones, copias de tarjetas y permisos, y un plan de seguridad y accesibilidad si ocupará por fases.",
      "https://www.sanjoseca.gov/home/showpublisheddocument/25901/638911217644770000",
    ],
    [
      "Roseville",
      "Placer",
      "Plan ahead for limited temporary occupancy in Roseville",
      "Roseville asks for a written request stating the reason, the requested date at least 30 days from the letter, and expected final approval. Apply online or at the Permit Center rather than in the field. Temporary approval may allow stocking or staff training, not opening to the public.",
      "Planifique con anticipación la ocupación temporal limitada en Roseville",
      "Roseville pide una solicitud escrita con el motivo, la fecha solicitada al menos 30 días después de la carta y la fecha prevista de aprobación final. Preséntela en línea o en el centro de permisos, no en la obra. El permiso temporal puede permitir surtir o capacitar, no abrir al público.",
      "https://www.roseville.ca.gov/Documents/Development%20Services/Applications%20Forms%20and%20Handouts/Building/Forms/Temporary%20Certificate%20of%20Occupancy.pdf?t=202602270110080",
    ],
    [
      "Clovis",
      "Fresno",
      "Check Clovis’s temporary occupancy deposit and separate utilities permit",
      "For approved early occupancy, get a separate permit and arrange the deposit based on the Building Official’s estimate of remaining labor and materials. The deposit is refundable after completion and issuance of the final certificate, but can be forfeited if the permit becomes void or is violated. A temporary utilities permit does not allow occupancy.",
      "Revise el depósito de ocupación temporal y el permiso separado de servicios en Clovis",
      "Para ocupar antes del final, obtenga el permiso separado y entregue el depósito calculado sobre la mano de obra y materiales pendientes. El depósito se devuelve tras terminar y recibir el certificado final, pero puede perderse si el permiso se anula o se incumple. Un permiso temporal de servicios no permite ocupar.",
      "https://ecode360.com/50002953",
    ],
    [
      "Santa Monica",
      "Los Angeles",
      "Check Santa Monica’s conditions for occupying part of an unfinished project",
      "Before using part of an unfinished permitted project, get temporary occupancy approval from the Building Official. The required accessibility features must be in place. The city may require security to guarantee completion of remaining work and payment of outstanding obligations.",
      "Verifique las condiciones de Santa Monica para ocupar parte de una obra sin terminar",
      "Antes de ocupar parte de una obra autorizada sin terminar, obtenga la aprobación temporal de Edificación. Deben estar listas las condiciones de accesibilidad aplicables. La ciudad puede exigir una garantía para terminar los trabajos y pagar las obligaciones pendientes.",
      "https://ecode360.com/42741672",
    ],
    [
      "Pasadena",
      "Los Angeles",
      "Complete Pasadena final inspections before using new or improved premises",
      "For covered new or expanded commercial, institutional or industrial buildings and tenant improvements, complete the required final inspections so Pasadena can issue the Certificate of Occupancy. This construction approval is separate from the city business license and the recurring rental inspection program.",
      "Complete las inspecciones finales antes de usar un local nuevo o mejorado en Pasadena",
      "Para edificios comerciales, institucionales o industriales nuevos o ampliados y mejoras de locales cubiertas, complete las inspecciones finales para que Pasadena emita el certificado de ocupación. Esta aprobación de obra es distinta de la licencia comercial y de las inspecciones periódicas de alquileres.",
      "https://www.cityofpasadena.net/planning/permit-center/apply-for-permit/",
    ],
    [
      "Long Beach",
      "Los Angeles",
      "Use Long Beach’s temporary occupancy form and its issued expiration",
      "For approved early use, identify the reason and remaining final-inspection work on Long Beach form APP-019. The form normally gives 30 days unless another period is stipulated. Use the issued expiration and obtain a renewal before it expires if continuing under temporary approval.",
      "Use el formulario de Long Beach y el vencimiento de la ocupación temporal emitida",
      "Para ocupar antes, indique el motivo y el trabajo pendiente de inspección en el formulario APP-019. El plazo habitual es de 30 días salvo indicación distinta. Respete el vencimiento emitido y obtenga la renovación antes de esa fecha si necesita continuar bajo la aprobación temporal.",
      "https://www.longbeach.gov/globalassets/lbcd/media-library/documents/formsapplications/app/app-019",
    ],
    [
      "Los Angeles",
      "Los Angeles",
      "Plan the Los Angeles occupancy certificate with your building permit",
      "For a new building or covered enlargement or alteration, request the occupancy certificate with the building permit application and request issuance in writing after compliant completion. The city can approve temporary occupancy during alterations or partial completion subject to safety restrictions, for no more than six months under the cited zoning provision.",
      "Planifique el certificado de ocupación junto con el permiso de obra de Los Ángeles",
      "Para un edificio nuevo o una ampliación o alteración cubierta, solicite el certificado junto con el permiso de obra y pida su emisión por escrito al terminar conforme a las reglas. La ciudad puede autorizar ocupación temporal con restricciones de seguridad por hasta seis meses según la disposición citada.",
      "https://codelibrary.amlegal.com/codes/los_angeles/latest/lamc/0-0-0-116895",
    ],
    [
      "Palo Alto",
      "Santa Clara",
      "Clear Palo Alto’s green building inspection before requesting temporary occupancy",
      "For covered commercial work or tenant improvements, use the city’s temporary occupancy packet. Complete the applicable green building final inspection and describe unfinished items and their expected completion. If requesting phased occupancy, submit the phasing plan for the affected areas.",
      "Complete la inspección de construcción sostenible antes de solicitar ocupación temporal en Palo Alto",
      "Para obra comercial o mejoras de un local cubiertas, use el expediente municipal de ocupación temporal. Complete la inspección final de construcción sostenible aplicable e indique el trabajo pendiente y cuándo espera terminarlo. Si solicita ocupar por fases, presente un plano de las áreas afectadas.",
      "https://www.paloalto.gov/files/assets/public/v/2/development-services/building-permits/tco-multi-family-ti-and-commercial-form_08042022.pdf",
    ],
    [
      "Santa Clara",
      "Santa Clara",
      "Request Santa Clara temporary occupancy or an extension in writing",
      "For early use of a permitted project, identify the areas on the attached plans and request Building Inspection approval. If you need an extension, submit the written request and application before the issued certificate expires. Do not continue occupying on an expired certificate.",
      "Solicite por escrito la ocupación temporal o una prórroga en Santa Clara",
      "Para ocupar antes de terminar una obra autorizada, indique las áreas en los planos adjuntos y solicite la aprobación de Inspección de Edificación. Presente por escrito la solicitud de prórroga antes de que venza el certificado. No siga ocupando el lugar con un certificado vencido.",
      "https://www.santaclaraca.gov/Home/ShowDocument?id=232",
    ],
    [
      "Mountain View",
      "Santa Clara",
      "Check Mountain View’s temporary use permit for private-property events",
      "For a covered short-term use of private property, such as a seasonal sales lot or a parking-lot sale, check Mountain View’s Temporary Use Permit. Confirm planning approval and any separately required permits for temporary structures before the event.",
      "Revise el permiso de uso temporal para eventos en predios privados de Mountain View",
      "Para un uso breve cubierto de un predio privado, como ventas de temporada o una venta en un estacionamiento, consulte el permiso de uso temporal. Confirme la autorización de Planeación y los permisos separados para estructuras temporales antes del evento.",
      "https://developmentpermits.mountainview.gov/non-residential/temporary-use-permit",
    ],
  ] as const;
  it.each(rows)(
    "checks the scoped project or event route in %s",
    (city, county, title, description, titleEs, descEs, source) => {
      const asOf = "2026-12-15";
      const p: BusinessProfile = {
        state: "CA",
        city,
        county,
        entityType: "llc",
        buildingUse: "commercial",
        projectTypes: city === "Mountain View" ? [] : ["alteration"],
        activities: city === "Mountain View" ? ["special-event"] : [],
      };
      const read = (p: BusinessProfile) =>
        evaluate({ ...p, isFormed: true }, { asOf }).items.find((x) => x.title === title);
      const item = read(p);
      expect(item).toMatchObject({ description, jurisdiction: "city", category: "permit" });
      expect(item?.url).toContain(source);
      expect(localizeText(item?.title ?? "", es)).toBe(titleEs);
      expect(localizeText(item?.description ?? "", es)).toBe(descEs);
      expect(read({ ...p, inUnincorporatedArea: true })).toBeUndefined();
      if (city === "Mountain View") {
        expect(read({ ...p, activities: [] })).toBeUndefined();
      } else {
        expect(read({ ...p, buildingUse: "residential" })).toBeUndefined();
        expect(read({ ...p, projectTypes: [] })).toBeUndefined();
        expect(read({ ...p, projectTypes: ["demolition"] })).toBeUndefined();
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
}

{
  {
    const asOf = "2026-12-12";
    const rows = [
      [
        "Brea",
        "Orange",
        "Get Brea’s certificate of occupancy for your business",
        "each individual tenant",
        "certificate_of_occupancy",
      ],
      [
        "Roseville",
        "Placer",
        "Check Roseville’s certificate of occupancy before opening or changing a business",
        "changes its name",
        "certificate_of_occupancy",
      ],
      [
        "Vacaville",
        "Solano",
        "Check Vacaville’s commercial certificate of occupancy before opening",
        "occupant load and construction type",
        "certificate_of_occupancy",
      ],
      [
        "Daly City",
        "San Mateo",
        "Distinguish Daly City’s occupancy certificate from a new business inspection",
        "a remodel that changes occupancy",
        "certificate_of_occupancy",
      ],
      [
        "Palmdale",
        "Los Angeles",
        "Submit Palmdale’s commercial zoning and occupancy review",
        "in addition to the business license application",
        "zoning",
      ],
      [
        "Redlands",
        "San Bernardino",
        "Submit Redlands’ zoning clearance for your proposed business site",
        "A signed lease is not required",
        "zoning",
      ],
      [
        "San Mateo",
        "San Mateo",
        "Check San Mateo’s written planning approval before occupancy",
        "written approval from the Zoning Administrator",
        "certificate_of_occupancy",
      ],
      [
        "San Leandro",
        "Alameda",
        "Get San Leandro zoning approval before license or permit issuance",
        "then seek zoning conformance",
        "zoning",
      ],
      [
        "Clovis",
        "Fresno",
        "Apply for Clovis occupancy approval with the building permit",
        "at the same time as the building permit",
        "certificate_of_occupancy",
      ],
      [
        "Sacramento",
        "Sacramento",
        "Get Sacramento’s commercial occupancy certificate after final inspections",
        "applicable permits pass final inspections and fees are paid",
        "certificate_of_occupancy",
        "2026-12-15",
      ],
    ] as const;
    const item = (p: BusinessProfile, title: string) =>
      evaluate(p, { asOf }).items.find((i) => i.title === title);
    describe("Commercial occupancy and zoning approvals", () => {
      it.each(rows)(
        "uses the correct approval and trigger for %s",
        (city, county, title, detail, _obligationType, checkedOn: string = asOf) => {
          const p: BusinessProfile = {
            state: "CA",
            city,
            county,
            entityType: "llc",
            naics: "445110",
            homeBased: false,
          };
          const i = item(p, title);
          expect(i).toMatchObject({
            jurisdiction: "city",
            category: "permit",
            kind: "prompt",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= checkedOn) },
          });
          expect(i?.description).toContain(detail);
          expect(i?.due).toBeUndefined();
          expect(item({ ...p, homeBased: undefined }, title)).toBeDefined();
          expect(item({ ...p, homeBased: true }, title)).toBeUndefined();
          expect(item({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
          expect(item({ ...p, city: "Redding", county: "Shasta" }, title)).toBeUndefined();
          expect(
            buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events.some((e) => e.title === title),
          ).toBe(false);
        },
      );
      it("keeps Sacramento’s tax certificate distinct from the building approval", () => {
        const p: BusinessProfile = {
          state: "CA",
          city: "Sacramento",
          county: "Sacramento",
          entityType: "llc",
          homeBased: false,
          naics: "445110",
        };
        const plan = evaluate(p, { asOf });
        expect(plan.items.some((i) => i.title === "Pay Sacramento business operations tax")).toBe(true);
        expect(
          item(p, "Get Sacramento’s commercial occupancy certificate after final inspections"),
        ).toBeDefined();
      });
    });
  } // california-occupancy-audit-175.test.ts
  {
    const date = "2026-12-13";
    type Row = readonly [city: string, home: boolean | null, kind: string, title: string, source: string];
    const rows: readonly Row[] = [
      [
        "Adelanto",
        false,
        "zoning",
        "Check Adelanto Planning’s commercial-site zoning clearance",
        "Zoning%20Clearance%20Review_2024.pdf",
      ],
      [
        "Banning",
        true,
        "home_occupation",
        "Get the Banning home occupation permit through SmartGov",
        "https://banningca.gov/964/Steps-to-Starting-Your-Business",
      ],
      [
        "Beaumont",
        false,
        "zoning",
        "Start Beaumont commercial licensing with zoning verification",
        "https://beaumontca.gov/71/Business-Licenses",
      ],
      [
        "Calimesa",
        null,
        "business_license",
        "Apply for a Calimesa business license before opening",
        "https://calimesa.gov/168/Business-Licenses",
      ],
      [
        "Calimesa",
        true,
        "home_occupation",
        "Obtain Calimesa home occupation approval before the business license",
        "https://ecode360.com/50359550",
      ],
      [
        "Calimesa",
        false,
        "certificate_of_occupancy",
        "Check Calimesa’s commercial certificate of occupancy packet",
        "Certificate-of-Occupancy-Business-License-Packet-PDF",
      ],
      [
        "Hemet",
        false,
        "certificate_of_occupancy",
        "Check Hemet’s certificate of occupancy for commercial premises",
        "https://www.hemetca.gov/DocumentCenter/View/10359/CERTIFICATE-OF-OCCUPANCY-PACKET-UPDATED-90624-1",
      ],
      [
        "Hemet",
        true,
        "home_occupation",
        "Get Hemet’s home occupation approval for a city residence",
        "https://hemetca.gov/DocumentCenter/View/685/Home-Occupation-Permit",
      ],
      [
        "San Jacinto",
        true,
        "home_occupation",
        "Check San Jacinto’s Planning review for a home business license",
        "https://ecode360.com/48631240",
      ],
      [
        "San Jacinto",
        false,
        "certificate_of_occupancy",
        "Check San Jacinto’s occupancy approval before moving into a business space",
        "BLNonProfitPk.pdf",
      ],
    ];
    const matches = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf: date }).items.find((item) => item.title === title);
    const location = (city: string): BusinessProfile => ({
      state: "CA",
      city,
      county: city === "Adelanto" ? "San Bernardino" : "Riverside",
      entityType: "llc",
      naics: "541511",
    });
    describe("California business premises and startup permits", () => {
      it.each(rows)(
        "matches location, premises, government evidence and Spanish in %s",
        (city, home, kind, title, source) => {
          const p = { ...location(city), ...(home === null ? {} : { homeBased: home }) };
          const item = matches(p, title);
          expect(item).toMatchObject({
            jurisdiction: "city",
            obligationType: kind,
            kind: "prompt",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
          });
          expect(JSON.stringify(item)).toContain(source);
          expect(matches({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
          expect(matches({ ...p, city: "Palo Alto", county: "Santa Clara" }, title)).toBeUndefined();
          if (home !== null) {
            expect(matches({ ...p, homeBased: !home }, title)).toBeUndefined();
          }
          expect(
            buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((x) => x.title === title),
          ).toBe(false);
        },
      );

      it("keeps Calimesa’s initial business license separate from a renewal and permit timing", () => {
        const p = { ...location("Calimesa"), homeBased: true };
        const steps = planLaunch(p, { startDate: date }).steps;
        const initial = steps.find(
          (x) => x.item.title === "Apply for a Calimesa business license before opening",
        );
        const renewal = steps.find((x) => x.item.title === "Use Calimesa’s OpenGov renewal process");
        expect(initial?.phase).toBe("license");
        expect(renewal?.phase).toBe("operate");
        expect(renewal?.dependsOn).toContain(initial?.item.id);
        expect(
          matches(p, "Obtain Calimesa home occupation approval before the business license")?.description,
        ).toContain("after the approved home permit takes effect");
      });

      it("does not treat a general business license as permission to use commercial premises", () => {
        const p = { ...location("San Jacinto"), homeBased: false };
        expect(
          matches(p, "Check San Jacinto’s occupancy approval before moving into a business space")
            ?.description,
        ).toContain("is not permission");
        expect(
          matches(
            { ...location("Adelanto"), homeBased: false },
            "Check Adelanto Planning’s commercial-site zoning clearance",
          )?.description,
        ).toContain("This is not the business license");
      });
    });
  }
}
