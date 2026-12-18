import { buildCalendar, evaluate, localizeText, planLaunch, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import { expect, it } from "vitest";

{
  {
    const rows = [
      [
        "San Francisco",
        "San Francisco",
        "Choose San Francisco’s ongoing entertainment permit",
        "If entertainment is a primary use of the business, check the Place of Entertainment permit. When it is a secondary use and ends within the city’s permitted hours, check Limited Live Performance instead. The city lists exceptions such as indoor recorded playlists without a live performer. Any separate fire assembly permit still applies.",
        "Elija el permiso de entretenimiento habitual en San Francisco",
        "Si el entretenimiento es un uso principal del negocio, revise el permiso de local de entretenimiento. Si es secundario y termina dentro del horario permitido, revise el permiso de actuación en vivo limitada. La ciudad enumera excepciones como la música grabada en interiores sin intérprete. Un permiso separado de reunión de Bomberos sigue siendo aplicable.",
        "https://www.sf.gov/get-place-entertainment-permit-your-business",
      ],
      [
        "Long Beach",
        "Los Angeles",
        "Check Long Beach’s annual permit for recurring entertainment",
        "For regular year-round entertainment, or more than 24 occasions at one location within 12 months, check the annual entertainment permit rather than the one-day occasional permit. Covered activities include amplified live music or live musical performances by more than two people. Follow the city’s separate administrative review instructions once approved.",
        "Revise el permiso anual de Long Beach para entretenimiento recurrente",
        "Para entretenimiento habitual todo el año o más de 24 ocasiones en un lugar en 12 meses, revise el permiso anual en vez del permiso ocasional de un día. Las actividades cubiertas incluyen música en vivo amplificada o actuaciones musicales en vivo de más de dos personas. Una vez aprobado, siga las instrucciones de revisión administrativa.",
        "https://www.longbeach.gov/finance/services-and-permits/entertainment-permit/",
      ],
      [
        "Los Angeles",
        "Los Angeles",
        "Check the Los Angeles Café Entertainment and Shows permit",
        "Restaurants offering covered live music, entertainment or karaoke should check the Police Commission’s Café Entertainment and Shows permit before providing it. The Office of Finance lists it under the Group 1 police permits. This permission does not replace zoning clearance or an applicable special-event approval.",
        "Verifique el permiso de café y espectáculos de Los Angeles",
        "Los restaurantes con música en vivo, entretenimiento o karaoke cubiertos deben consultar el permiso de café y espectáculos de la Comisión de Policía antes de ofrecerlos. Finanzas lo incluye entre los permisos policiales del Grupo 1. El permiso no sustituye la aprobación urbanística ni una autorización de evento especial que corresponda.",
        "https://business.lacity.gov/plan-business/starter-kits/starter-kit-restaurants",
      ],
      [
        "San Diego",
        "San Diego",
        "Check San Diego’s police permit for ongoing live entertainment",
        "For ongoing entertainment open to patrons, check the Police Regulated Business Activities application for the relevant live entertainment category. The city has separate ongoing and one-time application routes. Check the exemptions in Municipal Code section 33.1504 and any separate zoning approval rather than relying on a business tax certificate.",
        "Verifique el permiso policial de San Diego para entretenimiento habitual",
        "Para entretenimiento habitual abierto al público, consulte la solicitud municipal de actividad regulada por la Policía y elija la categoría de entretenimiento en vivo. Hay trámites distintos para actividades habituales y eventos únicos. Revise las exenciones de la sección 33.1504 y las aprobaciones urbanísticas; el certificado tributario no sustituye el permiso.",
        "https://www.sandiego.gov/treasurer/taxesfees/pdpermits/requirements",
      ],
      [
        "Oakland",
        "Alameda",
        "Choose Oakland’s Entertainment Venue or Central District permit",
        "Oakland replaced its former cabaret permit terminology with Entertainment Venue in 2024 and added a Central District Entertainment Venue permit type. Use the city’s venue guidance to check the address and proposed entertainment, including live music, DJs, comedy or karaoke. The city also lists rental and promoted events; verify the route rather than assuming a one-time permit covers recurring operation.",
        "Elija el permiso de local de entretenimiento de Oakland o del Distrito Central",
        "En 2024 Oakland cambió el nombre del permiso de cabaré a local de entretenimiento y agregó una modalidad para el Distrito Central. Use la guía municipal para verificar la dirección y las actividades, como música en vivo, DJ, comedia o karaoke. La ciudad también enumera alquileres y eventos con promotores; verifique el trámite en vez de asumir que un permiso único cubre una operación habitual.",
        "https://www.oaklandca.gov/Community/Events-Culture/Special-Activity-Permits/Entertainment-Venue-and-Central-District-Entertainment-Venue",
      ],
      [
        "Anaheim",
        "Orange",
        "Check Anaheim’s entertainment permit and police review",
        "Anaheim lists entertainment among the business activities subject to Police Department approval. If the venue plans covered entertainment, use the city’s Entertainment Permit forms and check with the city which planning approval applies at the site. A general business license alone does not complete the entertainment review.",
        "Verifique el permiso de entretenimiento y la revisión policial de Anaheim",
        "Anaheim incluye el entretenimiento entre las actividades comerciales sujetas a aprobación de la Policía. Si el local ofrecerá entretenimiento cubierto, consulte los formularios del permiso y confirme la aprobación urbanística aplicable al lugar. La licencia comercial ordinaria por sí sola no completa esa revisión.",
        "https://www.anaheim.net/639/Licenses-for-Police-Department-Approval",
      ],
      [
        "Riverside",
        "Riverside",
        "Use Riverside Police’s entertainment permit application",
        "Check the exceptions in Riverside Municipal Code’s entertainment chapter. If the planned entertainment is covered, submit the application and supporting approvals to Riverside Police before providing it. The city’s application says processing can take up to 90 days and directs permitted businesses to renew every two years.",
        "Use la solicitud de entretenimiento de la Policía de Riverside",
        "Revise las excepciones de el capítulo de entretenimiento del código de Riverside. Si la actividad está cubierta, presente la solicitud y las aprobaciones de respaldo a la Policía antes de ofrecerla. El formulario municipal señala que el trámite puede tardar hasta 90 días e indica renovar cada dos años.",
        "https://riversideca.gov/rpd/sites/riversideca.gov.rpd/files/pdf/permits/2026/ONG_Entertainment%20Permit%20Application%202024_FILLABLE.pdf",
      ],
      [
        "Fullerton",
        "Orange",
        "Check Fullerton’s entertainment permit and venue exceptions",
        "Fullerton requires a permit before providing covered entertainment on the premises. Chapter 3.08 includes live musical performances by three or more people among its covered activities, and lists exemptions, including certain standalone theaters. Check the full definitions and exemptions for the proposed setup.",
        "Verifique el permiso de entretenimiento de Fullerton y las excepciones del local",
        "Fullerton exige permiso antes de ofrecer entretenimiento cubierto en el predio. El capítulo 3.08 incluye actuaciones musicales en vivo de tres o más personas y enumera exenciones, como ciertos teatros independientes. Consulte las definiciones y exenciones completas para el montaje previsto.",
        "https://codelibrary.amlegal.com/codes/fullerton/latest/fullerton_ca/0-0-0-1623",
      ],
      [
        "Costa Mesa",
        "Orange",
        "Check Costa Mesa’s public entertainment regulatory permit",
        "For covered public entertainment such as live performances, check the regulatory permit under Article 11 and its exemptions. The city distinguishes this permit from other approvals; a park reservation or business license does not automatically satisfy the entertainment rules. Check separately whether the proposed food or beverage establishment needs land-use approval.",
        "Verifique el permiso regulatorio de entretenimiento público de Costa Mesa",
        "Para entretenimiento público cubierto, como actuaciones en vivo, revise el permiso regulatorio del artículo 11 y sus exenciones. La ciudad distingue este permiso de otras aprobaciones; reservar un parque u obtener licencia comercial no satisface automáticamente sus reglas. Verifique aparte si el local de alimentos o bebidas necesita una aprobación urbanística.",
        "https://ecode360.com/42612870",
      ],
      [
        "Santa Monica",
        "Los Angeles",
        "Check Santa Monica’s zoning limits for entertainment at restaurants",
        "A restaurant should check its zoning district and the city’s limits before adding entertainment. The zoning code’s restaurant entertainment section sets conditions that vary by location and calls for a separate Conditional Use Permit for entertainment beyond the applicable limits. This is separate from a one-time event or fire approval.",
        "Revise los límites urbanísticos de Santa Monica para entretenimiento en restaurantes",
        "Antes de agregar entretenimiento, el restaurante debe revisar su distrito y los límites municipales. La sección urbanística sobre entretenimiento en restaurantes establece condiciones según la ubicación y exige un permiso de uso condicional separado si se superan los límites aplicables. Es distinto de un permiso de evento único o de Bomberos.",
        "https://ecode360.com/43514344",
      ],
    ] as const;
    it.each(rows)(
      "checks the local ongoing entertainment route in %s",
      (city, county, title, description, titleEs, descEs, source) => {
        const asOf = "2026-12-15";
        const p: BusinessProfile = {
          state: "CA",
          city,
          county,
          entityType: "llc",
          naics: "722511",
          activities: ["public-entertainment"],
        };
        const read = (p: BusinessProfile) =>
          evaluate({ ...p, isFormed: true }, { asOf }).items.find((x) => x.title === title);
        const item = read(p);
        expect(item).toMatchObject({ description, jurisdiction: "city", category: "permit" });
        expect(item?.url).toContain(source);
        expect(read({ ...p, activities: ["event-venue"] })?.description).toBe(description);
        expect(localizeText(item?.title ?? "", es)).toBe(titleEs);
        expect(localizeText(item?.description ?? "", es)).toBe(descEs);
        expect(read({ ...p, inUnincorporatedArea: true })).toBeUndefined();
        expect(read({ ...p, activities: [] })).toBeUndefined();
        expect(read({ ...p, activities: ["special-event"] })).toBeUndefined();
        if (city === "Santa Monica") {
          expect(read({ ...p, naics: "541511" })).toBeUndefined();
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
  } // california-entertainment-278.test.ts
  {
    const rows = [
      {
        city: "Roseville",
        county: "Placer",
        isCounty: false,
        title: "Check Roseville’s entertainment establishment permit",
        description:
          "For covered entertainment open to the public, check the Police Department permit before operating. The entertainment chapter distinguishes DJs and dancing from ambient recorded music and exempts some invitation-only events. This is not the city’s temporary land-use approval.",
        titleEs: "Verifique el permiso de establecimiento de entretenimiento de Roseville",
        descEs:
          "Para entretenimiento cubierto abierto al público, consulte el permiso de la Policía antes de operar. El capítulo distingue DJ y baile de la música ambiental grabada y exime algunos eventos solo por invitación. No es la aprobación urbanística temporal.",
        links: ["https://www.roseville.ca.gov/police/resources/permits.php", "https://ecode360.com/42759011"],
      },
      {
        city: "Santa Ana",
        county: "Orange",
        isCounty: false,
        title: "Check Santa Ana’s entertainment permit category",
        description:
          "Use the city application to check the category for amplified music, dancing and operation after hours. The city’s packet distinguishes Category 1, with none of those features, from activities requiring an entertainment permit. Check any separate planning conditions on the premises.",
        titleEs: "Verifique la categoría del permiso de entretenimiento de Santa Ana",
        descEs:
          "Use la solicitud municipal para verificar la categoría según la música amplificada, el baile y el horario nocturno. El formulario distingue la categoría 1, sin esas características, de las actividades que requieren permiso de entretenimiento. Revise las condiciones urbanísticas separadas del local.",
        links: [
          "https://storage.googleapis.com/proudcity/santaanaca/uploads/2022/03/Entertainment-Permit-Complete-Packet-Editable.pdf",
          "https://library.municode.com/ca/santa_ana/codes/code_of_ordinances?nodeId=PTIITHCO_CH41ZO_ARTIIUSDIENPR_S41-194ACDWUNUR",
        ],
      },
      {
        city: "West Hollywood",
        county: "Los Angeles",
        isCounty: false,
        title: "Check West Hollywood’s incidental entertainment permit",
        description:
          "If entertainment is secondary to a commercial use, check the administrative permit or any higher-level permit. The code lists karaoke and live ambient music in specified businesses. Live amplified music or vocals and dancing are not allowed under the ordinary incidental route; check the separate temporary-use or special-event provisions where applicable.",
        titleEs: "Verifique el permiso de entretenimiento incidental de West Hollywood",
        descEs:
          "Si el entretenimiento es secundario al uso comercial, consulte el permiso administrativo u otro de nivel superior. El código enumera karaoke y música ambiental en vivo en ciertos negocios. La música o voz en vivo amplificada y el baile no se permiten por esta vía ordinaria; consulte las reglas separadas de uso temporal o eventos especiales, si corresponden.",
        links: ["https://ecode360.com/46116121"],
      },
      {
        city: "Burbank",
        county: "Los Angeles",
        isCounty: false,
        title: "Check Burbank’s permit for places of entertainment",
        description:
          "Owners or operators of a covered entertainment venue need the applicable license and permit before offering covered acts. File with Community Development. The code lets applicants combine the entertainment and public-dancing permit applications where both apply, and lists exemptions.",
        titleEs: "Verifique el permiso de Burbank para locales de entretenimiento",
        descEs:
          "Los propietarios u operadores de locales cubiertos necesitan la licencia y el permiso que correspondan antes de ofrecer actuaciones cubiertas. Presente la solicitud a Desarrollo Comunitario. El código permite combinar las solicitudes de entretenimiento y baile público cuando ambas corresponden y enumera exenciones.",
        links: ["https://ecode360.com/50604172"],
      },
      {
        city: "Glendale",
        county: "Los Angeles",
        isCounty: false,
        title: "Check Glendale’s live-entertainment business license tag",
        description:
          "For covered live entertainment, check the live-entertainment tag for the entertainment business license, rather than relying on ordinary business registration. The code treats public dancing separately and provides an exception for holders of a current, valid special district license. Check applicable zoning as well.",
        titleEs: "Verifique el endoso de Glendale para entretenimiento en vivo",
        descEs:
          "Para entretenimiento en vivo cubierto, consulte el endoso de la licencia comercial de entretenimiento. El registro comercial ordinario no basta. El código trata por separado el baile público y prevé una excepción para titulares de una licencia de distrito especial vigente. Revise también la zonificación.",
        links: [
          "https://ecode360.com/43342777",
          "https://www.glendaleca.gov/government/departments/community-development/neighborhood-services/licensing",
        ],
      },
      {
        city: "Ventura",
        county: "Ventura",
        isCounty: false,
        title: "Check Ventura’s administrative entertainment permit",
        description:
          "Ventura lists recurring entertainment at a business, such as weekly restaurant concerts, under its administrative Entertainment Permit. Use the city’s forms and check separately for a temporary special-event or alcohol-use approval if the activity calls for one.",
        titleEs: "Verifique el permiso administrativo de entretenimiento de Ventura",
        descEs:
          "Ventura incluye el entretenimiento habitual de un negocio, como conciertos semanales en un restaurante, en su permiso administrativo de entretenimiento. Consulte los formularios municipales y verifique por separado si corresponde un permiso temporal de evento especial o de venta de alcohol.",
        links: [
          "https://www.cityofventura.ca.gov/2822/Permit-Types-and-Processing-Guide",
          "https://www.cityofventura.ca.gov/2040/Application-Materials-and-Forms",
        ],
      },
      {
        city: "Santa Barbara",
        county: "Santa Barbara",
        isCounty: false,
        title: "Choose Santa Barbara’s permit for dancing with live entertainment",
        description:
          "If patrons will dance to live music, check the Police Department’s Live Entertainment dance application and its operating conditions. The city lists separate Limited Dance and Nightclub routes; select the form matching the proposed activity rather than using a general event application.",
        titleEs: "Elija el permiso de Santa Barbara para baile con entretenimiento en vivo",
        descEs:
          "Si los clientes bailarán con música en vivo, consulte la solicitud de baile con entretenimiento en vivo de la Policía y sus condiciones. La ciudad también ofrece trámites separados para baile limitado y clubes nocturnos; elija el formulario de la actividad prevista, no una solicitud general para eventos.",
        links: [
          "https://santabarbaraca.gov/business/business-permits",
          "https://santabarbaraca.gov/sites/default/files/documents/Business/Dance%20Permits/Live%20Entertainment%20Dance%20Permit.pdf",
        ],
      },
      {
        city: "Santa Cruz",
        county: "Santa Cruz",
        isCounty: false,
        title: "Choose Santa Cruz’s full or incidental entertainment permit",
        description:
          "Santa Cruz Police lists separate full and incidental entertainment applications. For live amplified entertainment, obtain the applicable Planning use permit before Police approval. Check which application fits the operation and follow its renewal instructions if you continue offering entertainment.",
        titleEs: "Elija el permiso de entretenimiento completo o incidental de Santa Cruz",
        descEs:
          "La Policía de Santa Cruz publica solicitudes separadas para entretenimiento completo e incidental. Para entretenimiento en vivo amplificado, obtenga el permiso de uso de Planificación antes de la aprobación policial. Verifique qué solicitud corresponde y siga sus instrucciones de renovación si continúa ofreciendo entretenimiento.",
        links: [
          "https://www.santacruzca.gov/Government/City-Departments/Police/Permits-and-Forms",
          "https://www.santacruzca.gov/files/assets/city/v/1/pd/documents/permits-and-forms/entertainment-permit-app-january-2025.pdf",
        ],
      },
      {
        city: "Modesto",
        county: "Stanislaus",
        isCounty: false,
        title: "Check Modesto’s Business Entertainment Permit",
        description:
          "For a covered place of entertainment, use the city’s Business Entertainment Permit process. The city lists exceptions for ambient music only, occupancy limits below 75, and venues hosting only private events. An event outside the permitted premises may require separate special-event approval.",
        titleEs: "Verifique el permiso comercial de entretenimiento de Modesto",
        descEs:
          "Para un establecimiento cubierto, use el trámite municipal de permiso comercial de entretenimiento. La ciudad enumera excepciones para solo música ambiental, aforo menor de 75 y locales que solo celebran eventos privados. Un evento fuera del local autorizado puede requerir un permiso separado de evento especial.",
        links: ["https://www.modestogov.com/2446/Entertainment-Permits", "https://www.modestogov.com/m/faq"],
      },
      {
        city: null,
        county: "Los Angeles",
        isCounty: true,
        title: "Check Los Angeles County’s entertainment business license",
        description:
          "For a business in unincorporated Los Angeles County, check whether the planned entertainment is among the activities licensed by the county Treasurer and Tax Collector. This entry does not apply City of Los Angeles rules; Malibu, Santa Clarita and Westlake Village are separately identified as county contract cities in the county guidance.",
        titleEs: "Verifique la licencia comercial de entretenimiento del Condado de Los Angeles",
        descEs:
          "Para un negocio en una zona no incorporada del Condado de Los Angeles, verifique si el entretenimiento previsto está entre las actividades autorizadas por la Tesorería y Recaudación del condado. Esta ficha no aplica las reglas de la Ciudad de Los Angeles. La guía del condado identifica por separado a Malibu, Santa Clarita y Westlake Village como ciudades contratantes.",
        links: [
          "https://ttc.lacounty.gov/business-license-requirements-2/",
          "https://ttc.lacounty.gov/business-license-general-information/",
        ],
      },
    ];
    it.each(rows)("checks the official entertainment route: $title", (row) => {
      const asOf = "2026-12-16";
      const p: BusinessProfile = {
        state: "CA",
        city: row.city ?? "Los Angeles",
        county: row.county,
        inUnincorporatedArea: row.isCounty,
        entityType: "llc",
        naics: "722511",
        activities: ["public-entertainment"],
      };
      const read = (x: BusinessProfile) =>
        evaluate({ ...x, isFormed: true }, { asOf }).items.find((i) => i.title === row.title);
      const item = read(p);
      expect(item).toMatchObject({
        jurisdiction: row.isCounty ? "county" : "city",
        category: "permit",
        description: row.description,
      });
      expect(item?.url).toEqual(expect.arrayContaining(row.links));
      expect(read({ ...p, activities: ["event-venue"] })?.description).toBe(row.description);
      expect(localizeText(item?.title ?? "", es)).toBe(row.titleEs);
      expect(localizeText(item?.description ?? "", es)).toBe(row.descEs);
      expect(read({ ...p, inUnincorporatedArea: !row.isCounty })).toBeUndefined();
      if (row.isCounty) {
        expect(read({ ...p, city: "Anaheim", county: "Orange" })).toBeUndefined();
      }
      expect(read({ ...p, activities: [] })).toBeUndefined();
      expect(read({ ...p, activities: ["special-event"] })).toBeUndefined();
      expect(
        planLaunch(p, { startDate: asOf }).steps.find((x) => x.item.title === row.title)?.item.description,
      ).toBe(row.description);
      expect(item?.nextDue).toBeUndefined();
      const cal = buildCalendar({ ...p, isFormed: true }, { from: asOf, to: "2028-01-01" });
      expect(cal.events.some((x) => x.title === row.title)).toBe(false);
      expect(toICS(cal.events)).not.toContain(row.title);
    });
  } // california-entertainment-279.test.ts
  {
    const rows = [
      {
        city: "San Mateo",
        county: "San Mateo",
        title: "Choose San Mateo’s annual or single-event entertainment permit",
        description:
          "Check the annual entertainment permit for a continuing business and the separate single-event application for a one-time event. Police guidance tells applicants to submit the completed application at least four weeks before the single event or before an annual permit expires. Check the supporting documents for your type of business.",
        titleEs: "Elija el permiso de entretenimiento anual o de evento único de San Mateo",
        descEs:
          "Para un negocio que ofrece entretenimiento habitual, revise el permiso anual. Para un evento único, use la solicitud separada. La Policía indica presentar la solicitud completa con al menos cuatro semanas de antelación al evento o al vencimiento del permiso anual. Revise los documentos exigidos para su negocio.",
        url: "https://www.cityofsanmateo.org/4805/Entertainment-Permit",
      },
      {
        city: "Fremont",
        county: "Alameda",
        title: "Check Fremont’s Place of Entertainment license",
        description:
          "Check Fremont Police’s Place of Entertainment license before offering covered live entertainment. In the application, describe the kind of entertainment, days and hours, and whether it is indoors or outdoors. The license route is separate from the temporary event permit and does not replace applicable planning approvals.",
        titleEs: "Verifique la licencia de local de entretenimiento de Fremont",
        descEs:
          "Consulte la licencia de local de entretenimiento de la Policía antes de ofrecer actuaciones cubiertas. Describa el tipo de entretenimiento, los días y horarios, y si será en interiores o al aire libre. Esta licencia es distinta del permiso temporal de evento y no sustituye las aprobaciones urbanísticas aplicables.",
        url: "https://www.fremontpolice.gov/i-want-to/get-a-permit-or-license/place-of-entertainment-poe",
      },
      {
        city: "Vista",
        county: "San Diego",
        title: "Choose Vista’s live entertainment permit class",
        description:
          "For covered live entertainment at your establishment, check the city's permit class based on alcohol, amplification and dancing. The city directs businesses to apply 45 days before starting entertainment or making certain changes. Check the planning restrictions before offering amplified entertainment outdoors.",
        titleEs: "Elija la categoría del permiso de entretenimiento en vivo de Vista",
        descEs:
          "Para entretenimiento en vivo cubierto en su local, revise la categoría según la venta de alcohol, la amplificación y el baile. La ciudad indica presentar la solicitud 45 días antes de comenzar o realizar ciertos cambios. Consulte las restricciones urbanísticas antes de ofrecer entretenimiento amplificado al aire libre.",
        url: "https://www.vista.gov/business/live-entertainment-permit",
      },
      {
        city: "Huntington Beach",
        county: "Orange",
        title: "Check Huntington Beach’s police entertainment permit",
        description:
          "For entertainment covered by the municipal code, apply to the Police Chief before seeking separate discretionary land-use approval, if needed. The city's exceptions distinguish incidental ambient recordings from a DJ operating the equipment. Check the complete exception before deciding no permit is needed.",
        titleEs: "Verifique el permiso policial de entretenimiento de Huntington Beach",
        descEs:
          "Para entretenimiento cubierto por el código municipal, solicite el permiso al jefe de Policía antes de tramitar una aprobación urbanística discrecional separada, si se requiere. Las excepciones distinguen grabaciones ambientales de un DJ que maneja el equipo. Consulte la excepción completa antes de decidir que no necesita permiso.",
        url: "https://ecode360.com/43794443",
      },
      {
        city: "Paramount",
        county: "Los Angeles",
        title: "Check Paramount’s live entertainment permit for food or drink venues",
        description:
          "If your establishment serves food or beverages for consumption on-site and plans covered amusement or live entertainment, check the City Council permit. The chapter provides for terms of up to one year and ends the permit on a qualifying ownership change. Use the actual permit term rather than assuming a universal renewal date.",
        titleEs:
          "Verifique el permiso de entretenimiento en vivo para locales de comida o bebida en Paramount",
        descEs:
          "Si su local sirve comida o bebidas para consumo allí y ofrecerá entretenimiento en vivo o una actividad cubierta, revise el permiso del Concejo Municipal. El capítulo prevé plazos de hasta un año y el permiso vence con ciertos cambios de propietario. Use el plazo de su permiso en vez de asumir una fecha universal.",
        url: "https://ecode360.com/43930794",
      },
      {
        city: "Orange",
        county: "Orange",
        title: "Check the City of Orange’s entertainment premises permit",
        description:
          "For covered entertainment open to the public, ask the Business Services Coordinator for the application to the Chief of Police. Check the entertainment premises chapter for exclusions. A regular business license alone is not this entertainment permit.",
        titleEs: "Verifique el permiso de local de entretenimiento de la Ciudad de Orange",
        descEs:
          "Para entretenimiento cubierto abierto al público, solicite al coordinador de Servicios Comerciales el formulario dirigido al jefe de Policía. Revise las exclusiones del capítulo de locales de entretenimiento. La licencia comercial ordinaria no sustituye este permiso.",
        url: "https://ecode360.com/43560923",
      },
      {
        city: "Palm Desert",
        county: "Riverside",
        title: "Check Palm Desert’s entertainment site plan",
        description:
          "For covered entertainment offered regularly during ordinary business hours, file an entertainment site plan with Planning for the business location. If a proposed event falls outside the approved plan, check the separate temporary entertainment permit. Review the code exceptions before applying.",
        titleEs: "Verifique el plan del local de entretenimiento de Palm Desert",
        descEs:
          "Para entretenimiento cubierto y habitual durante el horario comercial, presente a Planificación un plan de entretenimiento para el local. Si un evento queda fuera del plan aprobado, consulte el permiso temporal separado. Revise las excepciones del código antes de solicitarlo.",
        url: "https://ecode360.com/43774365",
      },
      {
        city: "Palm Springs",
        county: "Riverside",
        title: "Check Palm Springs’ public dance or dance hall permit",
        description:
          "If you plan to operate a public dance or public dance hall covered by the code, check the city manager’s permit route. The dance permit is separate from ordinary business licensing. Ask the city which application applies if you plan only a temporary public dance.",
        titleEs: "Verifique el permiso de baile público o salón de baile de Palm Springs",
        descEs:
          "Si piensa organizar un baile público u operar un salón de baile público cubierto por el código, consulte el permiso del administrador municipal. Es distinto de la licencia comercial ordinaria. Si solo planea un baile público temporal, confirme qué solicitud corresponde.",
        url: "https://ecode360.com/42991844",
      },
      {
        city: "Huntington Park",
        county: "Los Angeles",
        title: "Use Huntington Park’s dance and entertainment application",
        description:
          "For a covered dance or entertainment business, check the Community Development application and review checklist. The packet requests an existing city business license and an interior floor plan, and identifies other permit documents to check. Do not assume a business license alone provides entertainment approval.",
        titleEs: "Use la solicitud de baile y entretenimiento de Huntington Park",
        descEs:
          "Para un negocio de baile o entretenimiento cubierto, consulte la solicitud y la lista de revisión de Desarrollo Comunitario. El paquete pide una licencia comercial municipal vigente y un plano interior e identifica otros permisos que deben revisarse. La licencia comercial por sí sola no aprueba el entretenimiento.",
        url: "https://www.hpca.gov/DocumentCenter/View/12131/Dance-and-Entertainment-Permit-Application_Jan2026",
      },
      {
        city: "Bakersfield",
        county: "Kern",
        title: "Check Bakersfield’s public dance or dancehall business permit",
        description:
          "For a covered public dance or dancehall, check the city's business permit rules. The permit applies only to the original applicant and location and cannot be transferred. Review the city's separate operating conditions before planning a dance open to the public.",
        titleEs: "Verifique el permiso comercial de baile público o salón de baile de Bakersfield",
        descEs:
          "Para un baile público o salón de baile cubierto, consulte las reglas del permiso municipal. El permiso solo corresponde al solicitante y al local originales y no es transferible. Revise las condiciones operativas de la ciudad antes de planificar un baile abierto al público.",
        url: "https://content.civicplus.com/api/assets/ca-bakersfield/0ecb1628-fecc-4f1a-a337-0d9d53fcf0fe?cache=1800",
      },
    ];
    it.each(rows)("checks the entertainment permit route in $city", (r) => {
      const asOf = "2026-12-16";
      const profile: BusinessProfile = {
        state: "CA",
        city: r.city,
        county: r.county,
        entityType: "llc",
        naics: "722511",
        activities: ["public-entertainment"],
      };
      const read = (p: BusinessProfile) =>
        evaluate({ ...p, isFormed: true }, { asOf }).items.find((i) => i.title === r.title);
      const item = read(profile);
      expect(item).toMatchObject({ description: r.description, jurisdiction: "city", category: "permit" });
      expect(item?.url).toContain(r.url);
      expect(read({ ...profile, activities: ["event-venue"] })?.description).toBe(r.description);
      expect(localizeText(item?.title ?? "", es)).toBe(r.titleEs);
      expect(localizeText(item?.description ?? "", es)).toBe(r.descEs);
      expect(read({ ...profile, inUnincorporatedArea: true })).toBeUndefined();
      expect(read({ ...profile, activities: [] })).toBeUndefined();
      expect(read({ ...profile, activities: ["special-event"] })).toBeUndefined();
      expect(
        planLaunch(profile, { startDate: asOf }).steps.find((s) => s.item.title === r.title)?.item
          .description,
      ).toBe(r.description);
      expect(item?.nextDue).toBeUndefined();
      const c = buildCalendar({ ...profile, isFormed: true }, { from: asOf, to: "2028-01-01" });
      expect(c.events.some((e) => e.title === r.title)).toBe(false);
      expect(toICS(c.events)).not.toContain(r.title);
    });
  } // california-entertainment-280.test.ts
  {
    const rows = [
      {
        city: "Encinitas",
        county: "San Diego",
        isCounty: false,
        title: "Choose Encinitas’s entertainment or public dance permit",
        description:
          "Encinitas provides separate applications for an entertainment establishment admitting the public to performances and an establishment conducting public dances. Use the city’s regulatory permits guidance to select the applicable application and confirm any site plan and Sheriff review requirements.",
        titleEs: "Elija el permiso de entretenimiento o baile público de Encinitas",
        descEs:
          "Encinitas tiene solicitudes separadas para establecimientos que admiten al público a actuaciones y para establecimientos que organizan bailes públicos. Use la guía municipal de permisos regulatorios para elegir la solicitud y confirmar los requisitos de plano y revisión del Sheriff.",
        links: [
          "https://www.encinitasca.gov/government/departments/development-services/land-development-building/regulatory-permits",
          "https://www.encinitasca.gov/government/departments/applications-and-information/entertainment-establishment-permit-application",
          "https://www.encinitasca.gov/government/departments/applications-and-information/public-dance-permit-application",
        ],
      },
      {
        city: "Bellflower",
        county: "Los Angeles",
        isCounty: false,
        title: "Check Bellflower’s standard entertainment permit",
        description:
          "For covered performances or other public entertainment, check Bellflower’s entertainment permit and the chapter’s exemptions. The code treats recorded music alone differently if the establishment does not allow dancing or karaoke, and exempts certain invitation-only private events without an admission charge.",
        titleEs: "Verifique el permiso ordinario de entretenimiento de Bellflower",
        descEs:
          "Para actuaciones u otro entretenimiento público cubierto, revise el permiso de Bellflower y las exenciones del capítulo. El código distingue la música grabada sola si el establecimiento no permite baile ni karaoke, y exime ciertos eventos privados por invitación sin cobro de entrada.",
        links: ["https://ecode360.com/46363801"],
      },
      {
        city: "Pico Rivera",
        county: "Los Angeles",
        isCounty: false,
        title: "Choose Pico Rivera’s entertainment permit category",
        description:
          "For covered business entertainment, check the city code for Category 1 or Category 2 and the listed exemptions. The entertainment approval does not replace applicable land-use or alcohol licensing requirements. Do not use the rules for a nonrecurring private-property event as a substitute for an ongoing permit.",
        titleEs: "Elija la categoría del permiso de entretenimiento de Pico Rivera",
        descEs:
          "Para entretenimiento comercial cubierto, consulte las categorías 1 y 2 y las exenciones del código. La aprobación de entretenimiento no sustituye los requisitos de uso de suelo ni las licencias de alcohol aplicables. No use las reglas de un evento no recurrente en propiedad privada como sustituto del permiso habitual.",
        links: ["https://ecode360.com/44041874"],
      },
      {
        city: "Covina",
        county: "Los Angeles",
        isCounty: false,
        title: "Check Covina’s venue entertainment permit",
        description:
          "For covered entertainment at a business, check the venue permit in Article I and its exemptions. Covina regulates event promoters separately in Article II. Check both routes when using an outside promoter rather than assuming the venue approval covers the promoter.",
        titleEs: "Verifique el permiso de entretenimiento para locales de Covina",
        descEs:
          "Para entretenimiento cubierto en un negocio, consulte el permiso del local en el artículo I y sus exenciones. Covina regula a los promotores por separado en el artículo II. Si usa un promotor externo, revise ambas vías en vez de suponer que el permiso del local cubre al promotor.",
        links: ["https://ecode360.com/46911771"],
      },
      {
        city: "La Verne",
        county: "Los Angeles",
        isCounty: false,
        title: "Check La Verne’s permit for regular patron entertainment",
        description:
          "La Verne directs businesses offering regular patron entertainment, such as karaoke or live music, to its Entertainment Permit application. The city lists exceptions, including entertainment already approved under an applicable Conditional Use Permit and conducted within its conditions.",
        titleEs: "Verifique el permiso para entretenimiento habitual de La Verne",
        descEs:
          "La Verne dirige a los negocios con entretenimiento habitual para clientes, como karaoke o música en vivo, a su solicitud de permiso de entretenimiento. La ciudad enumera excepciones, incluido el entretenimiento aprobado mediante un permiso de uso condicional aplicable y realizado conforme a sus condiciones.",
        links: ["https://www.laverneca.gov/414/Entertainment-Permit"],
      },
      {
        city: "Cathedral City",
        county: "Riverside",
        isCounty: false,
        title: "Check Cathedral City’s public dance permit",
        description:
          "For a covered public dance, dancing club or public dance hall, use the city manager’s permit route. The code requires displaying an issued permit at the premises. Check the separate temporary provisions if the activity is only a one-time dance.",
        titleEs: "Verifique el permiso de baile público de Cathedral City",
        descEs:
          "Para un baile público, club de baile o salón de baile público cubierto, consulte el permiso del administrador municipal. El código exige exhibir el permiso emitido en el local. Revise las reglas temporales separadas si se trata de un solo baile.",
        links: ["https://ecode360.com/43664802"],
      },
      {
        city: "Escondido",
        county: "San Diego",
        isCounty: false,
        title: "Check Escondido’s cabaret permit for dancing at alcohol venues",
        description:
          "If the public will dance at an establishment licensed to sell alcohol for consumption on-site, check the police chief’s cabaret permit before allowing it. The municipal code places restrictions on dancing where alcohol is provided and makes the cabaret permit nontransferable.",
        titleEs: "Verifique el permiso de cabaré de Escondido para baile en locales con alcohol",
        descEs:
          "Si habrá baile público en un local autorizado a vender alcohol para consumo allí, consulte el permiso de cabaré del jefe de Policía antes de permitirlo. El código restringe el baile donde se ofrece alcohol y establece que el permiso no es transferible.",
        links: ["https://ecode360.com/43258381"],
      },
      {
        city: "El Cajon",
        county: "San Diego",
        isCounty: false,
        title: "Check El Cajon’s special operation license for cabarets and dance halls",
        description:
          "For a covered cabaret or dance hall, check the special operation license and submit the applicable application to Finance. The cabaret chapter requires this license in addition to compliance with the business tax and applicable operating rules.",
        titleEs: "Verifique la licencia especial de El Cajon para cabarés y salones de baile",
        descEs:
          "Para un cabaré o salón de baile cubierto, consulte la licencia de operación especial y presente la solicitud aplicable a Finanzas. El capítulo exige esta licencia además de cumplir el impuesto comercial y las reglas operativas aplicables.",
        links: ["https://ecode360.com/44368333", "https://ecode360.com/44368183"],
      },
      {
        city: "San Jose",
        county: "Santa Clara",
        isCounty: false,
        title: "Check San José’s Public Entertainment Permit",
        description:
          "For covered public entertainment at a business selling alcohol on-site, use San José Police’s Public Entertainment Permit guidance and check the fire marshal’s approved occupancy against the municipal definition. Also check the distinct public dance hall permit when patron dancing is planned. Do not use a one-day special-event permit as a substitute.",
        titleEs: "Verifique el permiso de entretenimiento público de San José",
        descEs:
          "Para entretenimiento público cubierto en un negocio que vende alcohol para consumo en el local, consulte la guía del permiso de la Policía y compare el aforo aprobado por Bomberos con la definición municipal. Si habrá baile para clientes, revise también el permiso separado de salón de baile público. No sustituya el trámite por un permiso de evento de un día.",
        links: [
          "https://www.sjpd.org/about-us/organization/office-of-the-chief-of-police/special-investigations-unit",
          "https://www.sjpd.org/records/fees/permit-fees",
        ],
      },
      {
        city: "San Diego",
        county: "San Diego",
        isCounty: true,
        title: "Check the San Diego County Sheriff’s public dance license",
        description:
          "For a covered public dance in unincorporated San Diego County, check the Sheriff’s public dance license application. This activity-specific license is separate from the county’s general business licensing policy and from city permits at incorporated addresses.",
        titleEs: "Verifique la licencia de baile público del Sheriff del Condado de San Diego",
        descEs:
          "Para un baile público cubierto en una zona no incorporada del Condado de San Diego, consulte la solicitud de licencia de baile público del Sheriff. Esta licencia para la actividad es distinta de la política general de licencias comerciales del condado y de los permisos municipales dentro de ciudades incorporadas.",
        links: [
          "https://www.sdsheriff.gov/i-want-to/get-a-permit-or-license/applications-and-forms",
          "https://www.sdsheriff.gov/home/showpublisheddocument/4962/637850026546970000",
        ],
      },
    ];
    it.each(rows)("checks the entertainment permit route: $title", (r) => {
      const asOf = "2026-12-16";
      const p: BusinessProfile = {
        state: "CA",
        city: r.city,
        county: r.county,
        entityType: "llc",
        naics: "722511",
        inUnincorporatedArea: r.isCounty,
        activities: ["public-entertainment"],
      };
      const itemFor = (q: BusinessProfile) =>
        evaluate({ ...q, isFormed: true }, { asOf }).items.find((i) => i.title === r.title);
      const i = itemFor(p);
      expect(i).toMatchObject({
        description: r.description,
        category: "permit",
        jurisdiction: r.isCounty ? "county" : "city",
      });
      expect(i?.url).toEqual(expect.arrayContaining(r.links));
      expect(itemFor({ ...p, activities: ["event-venue"] })?.description).toBe(r.description);
      expect(localizeText(i?.title ?? "", es)).toBe(r.titleEs);
      expect(localizeText(i?.description ?? "", es)).toBe(r.descEs);
      expect(itemFor({ ...p, inUnincorporatedArea: !r.isCounty })).toBeUndefined();
      if (r.isCounty) {
        expect(itemFor({ ...p, city: "Irvine", county: "Orange" })).toBeUndefined();
      }
      expect(itemFor({ ...p, activities: [] })).toBeUndefined();
      expect(itemFor({ ...p, activities: ["special-event"] })).toBeUndefined();
      expect(
        planLaunch(p, { startDate: asOf }).steps.find((s) => s.item.title === r.title)?.item.description,
      ).toBe(r.description);
      expect(i?.nextDue).toBeUndefined();
      const c = buildCalendar({ ...p, isFormed: true }, { from: asOf, to: "2028-01-01" });
      expect(c.events.some((e) => e.title === r.title)).toBe(false);
      expect(toICS(c.events)).not.toContain(r.title);
    });
  } // california-entertainment-281.test.ts
  {
    const rows = [
      {
        city: "Artesia",
        county: "Los Angeles",
        title: "Choose Artesia’s long-term or temporary entertainment permit",
        description:
          "For covered live entertainment in a restaurant, bar or other business, check the long-term or temporary permit route. The city’s definition excludes instrumental or mechanical music alone and public dances with their own permit. Check the remaining definitions and exceptions for your activity.",
        titleEs: "Elija el permiso de entretenimiento temporal o de largo plazo de Artesia",
        descEs:
          "Para entretenimiento en vivo cubierto en un restaurante, bar u otro negocio, consulte el trámite temporal o de largo plazo. La definición excluye la música instrumental o mecánica por sí sola y los bailes públicos que ya tienen permiso propio. Revise las demás definiciones y excepciones.",
        links: ["https://ecode360.com/43214780"],
      },
      {
        city: "Hayward",
        county: "Alameda",
        title: "Check Hayward’s Limited Entertainment Permit for indoor amplified sound",
        description:
          "Hayward’s Limited Entertainment Permit covers eligible small-scale amplified entertainment indoors when it is secondary to the main use. Apply through the e-Permit Portal and check the required materials. Ask Planning about a different route if the entertainment is the primary use or does not meet the limited criteria.",
        titleEs: "Verifique el permiso limitado de Hayward para sonido amplificado en interiores",
        descEs:
          "El permiso limitado de Hayward cubre el entretenimiento amplificado de pequeña escala en interiores cuando es secundario al uso principal y reúne los requisitos. Presente la solicitud en el portal electrónico y revise los documentos requeridos. Consulte a Planificación si se trata del uso principal o no cumple los criterios.",
        links: ["https://hayward-ca.gov/services/permits/limited-entertainment-permit"],
      },
      {
        city: "Upland",
        county: "San Bernardino",
        title: "Check Upland’s live entertainment permit and existing approvals",
        description:
          "Before offering covered live entertainment open to the public, check the city’s written permit. The chapter lists exceptions, including certain venues with a Conditional Use Permit that expressly approves live entertainment, and certain temporary events where the special-event permit allows it.",
        titleEs: "Verifique el permiso de entretenimiento en vivo de Upland y las aprobaciones existentes",
        descEs:
          "Antes de ofrecer entretenimiento en vivo cubierto y abierto al público, consulte el permiso municipal por escrito. El capítulo enumera excepciones, incluidos ciertos locales cuyo permiso de uso condicional autoriza expresamente el entretenimiento y ciertos eventos temporales cuyo permiso lo permite.",
        links: ["https://ecode360.com/44424361"],
      },
      {
        city: "South Gate",
        county: "Los Angeles",
        title: "Check South Gate’s entertainment business permit",
        description:
          "For covered public-facing performances, check the entertainment application in the business regulation chapter. Its definition excludes mechanical music alone. Also check the planning permit procedure for the address; an entertainment business permit is not a substitute for applicable land-use approval.",
        titleEs: "Verifique el permiso comercial de entretenimiento de South Gate",
        descEs:
          "Para actuaciones cubiertas dirigidas al público, consulte la solicitud del capítulo de regulación comercial. Su definición excluye la música mecánica por sí sola. Consulte también el trámite urbanístico para la dirección; el permiso comercial de entretenimiento no sustituye la aprobación de uso de suelo aplicable.",
        links: ["https://ecode360.com/48125248", "https://ecode360.com/48151861"],
      },
      {
        city: "Manteca",
        county: "San Joaquin",
        title: "Check Manteca’s public or private dance permit",
        description:
          "For covered public or private dancing on the premises, check the city’s dance permit and its exclusions. The chapter also treats certain live music performances without seating for each patron as public dances. Other city or state licenses do not by themselves satisfy this permit requirement.",
        titleEs: "Verifique el permiso de baile público o privado de Manteca",
        descEs:
          "Para baile público o privado cubierto en el local, revise el permiso municipal y sus exclusiones. El capítulo también trata algunas actuaciones de música en vivo sin asiento para cada cliente como bailes públicos. Otras licencias municipales o estatales no cumplen por sí solas este requisito.",
        links: ["https://ecode360.com/44084640"],
      },
      {
        city: "Downey",
        county: "Los Angeles",
        title: "Check Downey’s public dance hall or café entertainment permit",
        description:
          "For covered public dancing, dance halls or café entertainment, check the permit issued by the police chief. The code treats qualifying civic dances and dancing clubs differently: an application is still submitted for the police chief to confirm the classification.",
        titleEs: "Verifique el permiso de salón de baile público o entretenimiento de café de Downey",
        descEs:
          "Para baile público, salones de baile o entretenimiento de café cubiertos, consulte el permiso del jefe de Policía. El código trata de manera distinta algunos bailes cívicos y clubes de baile: se presenta una solicitud para que el jefe de Policía confirme la clasificación.",
        links: ["https://ecode360.com/44397043"],
      },
      {
        city: "San Leandro",
        county: "Alameda",
        title: "Check San Leandro’s zoning use permit for recurring entertainment",
        description:
          "Check the zoning district and the city’s Entertainment Events definition for regular programming. The definition can cover qualifying events scheduled on more than six days in a calendar year. Some districts require a use permit even when entertainment is accessory to a permitted business. This is separate from one-time temporary-use review.",
        titleEs: "Verifique el permiso de uso de San Leandro para entretenimiento recurrente",
        descEs:
          "Revise el distrito urbanístico y la definición municipal de eventos de entretenimiento si ofrecerá programación habitual. La definición puede cubrir eventos que reúnan los requisitos y se programen en más de seis días del año natural. Algunos distritos exigen permiso de uso incluso cuando el entretenimiento es accesorio a un negocio permitido. Es distinto de la revisión temporal para un solo evento.",
        links: ["https://ecode360.com/44058357", "https://ecode360.com/44057577"],
      },
      {
        city: "Lakewood",
        county: "Los Angeles",
        title: "Check Lakewood’s permit for places of entertainment",
        description:
          "For covered entertainment at a restaurant, hotel or other venue, check the business permit chapter. It distinguishes entertainment permits from separately permitted public dances and excludes certain licensed theaters, concert halls and similar venues. Check the applicable category before applying.",
        titleEs: "Verifique el permiso para locales de entretenimiento de Lakewood",
        descEs:
          "Para entretenimiento cubierto en un restaurante, hotel u otro local, consulte el capítulo de permisos comerciales. Distingue el permiso de entretenimiento del permiso separado para bailes públicos y excluye ciertos teatros, salas de conciertos y locales similares con licencia. Verifique la categoría antes de solicitarla.",
        links: ["https://ecode360.com/45609844"],
      },
      {
        city: "Ontario",
        county: "San Bernardino",
        title: "Check Ontario’s zoning approval for live entertainment",
        description:
          "Check the zoning district and whether live entertainment is part of another business or the main use. In the Downtown Mixed Use district, the code distinguishes an administrative route tied to an eligible full-service restaurant or alcoholic beverage manufacturer’s tasting room from the Conditional Use Permit route for standalone entertainment. Check the address and proposal with Planning.",
        titleEs: "Verifique la aprobación urbanística de Ontario para entretenimiento en vivo",
        descEs:
          "Revise el distrito y si el entretenimiento en vivo forma parte de otro negocio o es el uso principal. En el distrito céntrico de uso mixto, el código distingue la aprobación administrativa vinculada a un restaurante de servicio completo que reúna los requisitos o a una sala de degustación de un fabricante de bebidas alcohólicas, del permiso de uso condicional para un local independiente de entretenimiento. Consulte la dirección y la propuesta con Planificación.",
        links: [
          "https://content.ontarioca.gov/sites/default/files/2025-06/Chapter%205.0%20-%20Zoning%20and%20Land%20Use_Rev%2002-18-2025.pdf#page=43",
          "https://content.ontarioca.gov/sites/default/files/2025-01/FILLABLE%20FORM_Application_Admin%20Use%20Permit%20-%20Downtown_Rev%209.9.2024.pdf#page=12",
        ],
      },
      {
        city: "Chula Vista",
        county: "San Diego",
        title: "Check Chula Vista’s public dance or dance hall license",
        description:
          "For a covered dance or dance hall business, check the city’s separate Dance/Dance Halls license category. The city lists it per location and identifies police review for regulated businesses. Confirm the proposed activities with Business Licensing rather than relying on an ordinary business license or an unrelated temporary event permit.",
        titleEs: "Verifique la licencia de baile público o salón de baile de Chula Vista",
        descEs:
          "Para un negocio de baile o salón de baile cubierto, consulte la categoría municipal separada de bailes y salones de baile. La ciudad la enumera por local e indica revisión policial para negocios regulados. Confirme las actividades propuestas con Licencias Comerciales en vez de depender de la licencia ordinaria o de un permiso temporal no relacionado.",
        links: ["https://www.chulavistaca.gov/416/Business-License-Taxes-Fees"],
      },
    ];
    it.each(rows)("checks the entertainment permit route: $title", (r) => {
      const asOf = "2026-12-16";
      const p: BusinessProfile = {
        state: "CA",
        city: r.city,
        county: r.county,
        entityType: "llc",
        naics: "722511",
        activities: ["public-entertainment"],
      };
      const itemFor = (q: BusinessProfile) =>
        evaluate({ ...q, isFormed: true }, { asOf }).items.find((i) => i.title === r.title);
      const i = itemFor(p);
      expect(i).toMatchObject({ description: r.description, category: "permit", jurisdiction: "city" });
      expect(i?.url).toEqual(expect.arrayContaining(r.links));
      expect(itemFor({ ...p, activities: ["event-venue"] })?.description).toBe(r.description);
      expect(localizeText(i?.title ?? "", es)).toBe(r.titleEs);
      expect(localizeText(i?.description ?? "", es)).toBe(r.descEs);
      expect(itemFor({ ...p, inUnincorporatedArea: true })).toBeUndefined();
      expect(itemFor({ ...p, activities: [] })).toBeUndefined();
      expect(itemFor({ ...p, activities: ["special-event"] })).toBeUndefined();
      expect(
        planLaunch(p, { startDate: asOf }).steps.find((s) => s.item.title === r.title)?.item.description,
      ).toBe(r.description);
      expect(i?.nextDue).toBeUndefined();
      const c = buildCalendar({ ...p, isFormed: true }, { from: asOf, to: "2028-01-01" });
      expect(c.events.some((e) => e.title === r.title)).toBe(false);
      expect(toICS(c.events)).not.toContain(r.title);
    });
  }
}
