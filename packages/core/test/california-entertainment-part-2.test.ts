import { buildCalendar, evaluate, localizeText, planLaunch, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import { expect, it } from "vitest";

{
  {
    const rows = [
      {
        city: "Oxnard",
        county: "Ventura",
        isCounty: false,
        category: "filing",
        title: "Check Oxnard’s business tax classification for entertainment",
        description:
          "Oxnard does not require a standalone entertainment permit merely to present entertainment. Businesses providing entertainment still need to check the entertainment business tax classification for their type of venue. Other clearances, including planning and applicable approval for a separate special event, may still apply.",
        titleEs: "Verifique la clasificación tributaria de Oxnard para entretenimiento",
        descEs:
          "Oxnard no exige un permiso separado por el mero hecho de ofrecer entretenimiento. Los negocios que lo ofrecen deben verificar la clasificación del impuesto comercial según su tipo de local. Todavía pueden corresponder otras aprobaciones, como planificación o el permiso para un evento especial separado.",
        links: [
          "https://codelibrary.amlegal.com/codes/oxnard/latest/oxnard_ca/0-0-0-71234",
          "https://codelibrary.amlegal.com/codes/oxnard/latest/oxnard_ca/0-0-0-70624",
          "https://www.oxnard.gov/finance/business-licensing/",
        ],
      },
      {
        city: "Lemon Grove",
        county: "San Diego",
        isCounty: false,
        category: "permit",
        title: "Choose Lemon Grove’s entertainment permit class",
        description:
          "For a covered entertainment establishment, check the city’s entertainment permit chapter and its three classes before applying. The city regulates dances and dance halls in a separate chapter. Check which route applies if your patrons will dance.",
        titleEs: "Elija la categoría del permiso de entretenimiento de Lemon Grove",
        descEs:
          "Para un establecimiento de entretenimiento cubierto, consulte el capítulo del permiso y sus tres categorías antes de presentar la solicitud. La ciudad regula los bailes y salones de baile en un capítulo separado. Si habrá baile de clientes, verifique qué trámite corresponde.",
        links: ["https://ecode360.com/44605905", "https://ecode360.com/44605878"],
      },
      {
        city: "Stanton",
        county: "Orange",
        isCounty: false,
        category: "permit",
        title: "Check Stanton’s conditional use permit for outdoor amplified entertainment",
        description:
          "Where zoning allows it, amplified live entertainment normally takes place indoors. Stanton requires a Conditional Use Permit for covered outdoor amplified live entertainment, including outdoor dining areas. The city separately lists exceptions for qualifying indoor activity and business licensing requirements for nonexempt entertainment.",
        titleEs:
          "Verifique el permiso de uso condicional de Stanton para entretenimiento amplificado al aire libre",
        descEs:
          "Donde lo permite la zonificación, el entretenimiento en vivo amplificado normalmente se realiza en interiores. Stanton exige un permiso de uso condicional para entretenimiento amplificado cubierto al aire libre, incluidas las áreas de comedor. La ciudad enumera por separado las excepciones en interiores y la licencia comercial para entretenimiento no exento.",
        links: ["https://ecode360.com/43156807"],
      },
      {
        city: "Cypress",
        county: "Orange",
        isCounty: false,
        category: "permit",
        title: "Choose Cypress’s live or special entertainment permit",
        description:
          "Cypress distinguishes live entertainment at a public place for more than five days per calendar year from the special entertainment route for five or fewer days. Check the code’s exemptions and count planned days before selecting the permit.",
        titleEs: "Elija el permiso habitual o especial de entretenimiento de Cypress",
        descEs:
          "Cypress distingue el entretenimiento en vivo en un lugar público durante más de cinco días por año natural del permiso especial para cinco días o menos. Consulte las exenciones y cuente los días previstos antes de elegir el trámite.",
        links: ["https://ecode360.com/43171207", "https://ecode360.com/43171308"],
      },
      {
        city: "Buena Park",
        county: "Orange",
        isCounty: false,
        category: "permit",
        title: "Check Buena Park’s entertainment permit and exemptions",
        description:
          "For covered entertainment, file the application with the city manager or designee. The code distinguishes ordinary electronic playback from a disc jockey or announcer providing vocal entertainment. It also lists exclusions such as qualifying private-club entertainment.",
        titleEs: "Verifique el permiso de entretenimiento de Buena Park y sus exenciones",
        descEs:
          "Para entretenimiento cubierto, presente la solicitud al administrador municipal o a su representante. El código distingue la reproducción electrónica ordinaria de un DJ o locutor que ofrece entretenimiento vocal. También enumera exclusiones como ciertas actividades de clubes privados.",
        links: ["https://ecode360.com/42919855"],
      },
      {
        city: "San Gabriel",
        county: "Los Angeles",
        isCounty: false,
        category: "permit",
        title: "Check San Gabriel’s written permit for public dances",
        description:
          "Before conducting a covered public dance or operating a public dance hall, check the municipal code’s written City Council permit. Review the issuance rules and any operating restrictions; a regular business license does not establish dance approval.",
        titleEs: "Verifique el permiso escrito de San Gabriel para bailes públicos",
        descEs:
          "Antes de realizar un baile público cubierto u operar un salón de baile público, consulte el permiso escrito del Concejo Municipal. Revise las reglas de emisión y funcionamiento; una licencia comercial ordinaria no autoriza por sí sola el baile.",
        links: [
          "https://codelibrary.amlegal.com/codes/sangabriel/latest/sangabriel_ca/0-0-0-5422",
          "https://codelibrary.amlegal.com/codes/sangabriel/latest/sangabriel_ca/0-0-0-5425",
        ],
      },
      {
        city: "Westminster",
        county: "Orange",
        isCounty: false,
        category: "permit",
        title: "Check Westminster’s police entertainment permit",
        description:
          "For covered entertainment at premises open to the public, check the permit from the chief of police. Review the exceptions for ordinary recorded playback and certain private-club entertainment. Separate permission rules apply to entertainment during closing hours.",
        titleEs: "Verifique el permiso policial de entretenimiento de Westminster",
        descEs:
          "Para entretenimiento cubierto en un local abierto al público, consulte el permiso del jefe de Policía. Revise las excepciones sobre reproducción de música grabada y ciertas actividades de clubes privados. El entretenimiento durante horas de cierre tiene reglas de autorización separadas.",
        links: ["https://ecode360.com/43508877"],
      },
      {
        city: "Garden Grove",
        county: "Orange",
        isCounty: false,
        category: "permit",
        title: "Check Garden Grove’s land-use approval for live entertainment",
        description:
          "Check the city’s land-use matrix and the standards for the business and activity. Covered entertainment uses can require a Conditional Use Permit, and changing or intensifying entertainment at an existing alcohol-licensed business may require new approval. Do not assume the existing business license or permit covers the expanded activity.",
        titleEs: "Verifique la aprobación de uso de suelo para entretenimiento en vivo de Garden Grove",
        descEs:
          "Consulte la matriz de usos de suelo y las normas del negocio y de la actividad. El entretenimiento cubierto puede requerir un permiso de uso condicional. Cambiar o intensificar el entretenimiento en un negocio con licencia de alcohol puede requerir una nueva aprobación. No suponga que la licencia o permiso existente cubre la ampliación.",
        links: [
          "https://ecode360.com/42531273",
          "https://ggcity.org/sites/default/files/2023-05/cup-general-information-updated-2023-final-5-16-2023.pdf",
        ],
      },
      {
        city: "Sacramento",
        county: "Sacramento",
        isCounty: true,
        category: "permit",
        title: "Check Sacramento County’s special business license for dancing",
        description:
          "For a covered public or club dance, dancing club or public dance hall in unincorporated Sacramento County, check the county Special Business License. Some qualifying organizational or school dances are exempt from that license but may remain subject to operating rules. This is distinct from the City of Sacramento’s entertainment permit.",
        titleEs: "Verifique la licencia comercial especial de baile del Condado de Sacramento",
        descEs:
          "Para un baile público o de club, club de baile o salón de baile público cubierto en una zona no incorporada del condado, consulte la licencia comercial especial. Algunos bailes de organizaciones o escuelas están exentos de la licencia, pero pueden seguir sujetos a reglas de funcionamiento. No es el permiso de entretenimiento de la Ciudad de Sacramento.",
        links: [
          "https://ecode360.com/44022051",
          "https://finance.saccounty.gov/us/en/tax/business-licensing.html",
        ],
      },
      {
        city: "Roseville",
        county: "Placer",
        isCounty: true,
        category: "permit",
        title: "Check Placer County’s public dance special business license",
        description:
          "For a covered public dance outside incorporated cities in Placer County, check the county’s Special Business License. This is an activity-specific approval, separate from the county’s general business license or a city entertainment permit.",
        titleEs: "Verifique la licencia comercial especial para bailes públicos del Condado de Placer",
        descEs:
          "Para un baile público cubierto fuera de las ciudades incorporadas del Condado de Placer, consulte la licencia comercial especial del condado. Es una aprobación para la actividad, distinta de la licencia comercial general del condado o de un permiso municipal de entretenimiento.",
        links: ["https://ecode360.com/43573057"],
      },
    ];
    it.each(rows)("checks the entertainment route: $title", (r) => {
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
        category: r.category,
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
  } // california-entertainment-283.test.ts
  {
    const rows = [
      {
        city: "Folsom",
        county: "Sacramento",
        isCounty: false,
        category: "permit",
        title: "Check Folsom’s Sutter Street entertainment permit",
        description:
          "For covered entertainment open to the public in the designated Sutter Street Entertainment District, use the city’s Entertainment Permit route. Ordinary recorded playback without dancing is exempt from this permit. Do not assume this district permit covers sites elsewhere or replaces zoning approval.",
        titleEs: "Verifique el permiso de entretenimiento de Sutter Street en Folsom",
        descEs:
          "Para entretenimiento cubierto y abierto al público en el distrito designado de Sutter Street, tramite el permiso municipal. La reproducción normal de grabaciones sin baile está exenta de este permiso. No suponga que el permiso cubre locales fuera del distrito o sustituye la aprobación de zonificación.",
        links: [
          "https://ecode360.com/51019444",
          "https://www.folsom.ca.us/government/community-development/planning-services/planning-applications-forms-and-fees",
        ],
      },
      {
        city: "Rancho Cordova",
        county: "Sacramento",
        isCounty: false,
        category: "permit",
        title: "Check Rancho Cordova’s special business license for dancing",
        description:
          "For a covered public dance, club dance, dancing club or dance hall, check the city Special Business License for that activity. This is not the ordinary city business license or the separate unincorporated county process.",
        titleEs: "Verifique la licencia comercial especial de baile de Rancho Cordova",
        descEs:
          "Para un baile público o de club, un club de baile o un salón de baile cubierto, consulte la licencia comercial especial de la ciudad para esa actividad. No es la licencia comercial ordinaria ni el trámite para zonas no incorporadas del condado.",
        links: [
          "https://ecode360.com/47909995",
          "https://www.cityofranchocordova.org/businesses/business-resources/apply-for-a-license-or-permit-businesses/business-license",
        ],
      },
      {
        city: "Elk Grove",
        county: "Sacramento",
        isCounty: false,
        category: "permit",
        title: "Check Elk Grove’s special business license for dance clubs and halls",
        description:
          "For covered dance clubs, halls and public dances, use the city’s Special Business License rather than its general license alone. The Police Department approves special licenses and the city requires owner fingerprinting.",
        titleEs: "Verifique la licencia comercial especial para clubes y salones de baile de Elk Grove",
        descEs:
          "Para clubes y salones de baile y bailes públicos cubiertos, tramite la licencia comercial especial municipal; la licencia general no basta. La Policía aprueba estas licencias y la ciudad exige las huellas dactilares del titular.",
        links: [
          "https://elkgrove.gov/business-license/types-business-licenses",
          "https://ecode360.com/50234124",
        ],
      },
      {
        city: "Citrus Heights",
        county: "Sacramento",
        isCounty: false,
        category: "permit",
        title: "Check Citrus Heights’ special business license for dance facilities",
        description:
          "For a covered dance facility within the city, use the Business License Division’s General/Special Business License route. The city lists dance facilities as a special-license activity, not a category covered by the general license alone.",
        titleEs: "Verifique la licencia comercial especial para instalaciones de baile de Citrus Heights",
        descEs:
          "Para una instalación de baile cubierta dentro de la ciudad, consulte el trámite de licencias comerciales generales y especiales. La ciudad incluye estas instalaciones entre las actividades con licencia especial; la licencia general no basta.",
        links: ["https://www.citrusheights.net/812/Special-Business-License"],
      },
      {
        city: "Palmdale",
        county: "Los Angeles",
        isCounty: false,
        category: "permit",
        title: "Check Palmdale’s entertainment and dance business permits",
        description:
          "Use the city’s Entertainment Business Permit application for proposed ongoing entertainment or dancing. The form asks about the activity and site and includes planning review; confirm which entertainment or dance approval applies rather than applying only for a temporary event.",
        titleEs: "Verifique los permisos comerciales de entretenimiento y baile de Palmdale",
        descEs:
          "Use la solicitud municipal de permiso comercial de entretenimiento para actividades continuas de entretenimiento o baile. El formulario pide datos de la actividad y el local e incluye revisión de planificación. Confirme qué aprobación corresponde en vez de solicitar solo un permiso temporal.",
        links: [
          "https://www.cityofpalmdaleca.gov/207/Business-Permits",
          "https://cityofpalmdaleca.gov/DocumentCenter/View/302/Entertainment-Permit-PDF",
        ],
      },
      {
        city: "Lynwood",
        county: "Los Angeles",
        isCounty: false,
        category: "permit",
        title: "Check Lynwood’s written permit for public or club dancing",
        description:
          "Before operating a covered dance hall or club, or offering a public, club or tavern dance, check Lynwood’s written dance permit. The city’s dance and occupational licensing provisions are distinct from a general business license.",
        titleEs: "Verifique el permiso escrito para bailes públicos o de clubes de Lynwood",
        descEs:
          "Antes de operar un salón o club de baile cubierto u ofrecer un baile público, de club o de taberna, consulte el permiso escrito municipal. Las disposiciones sobre baile y licencias de actividad son distintas de la licencia comercial general.",
        links: ["https://ecode360.com/51372772"],
      },
      {
        city: "Placentia",
        county: "Orange",
        isCounty: false,
        category: "permit",
        title: "Check Placentia’s police entertainment permit for food-service venues",
        description:
          "A public restaurant, coffee shop or other refreshment venue offering covered entertainment should use the chief of police’s entertainment permit route. Check the code exceptions, including a dance already covered by a valid dance permit, and ask Planning whether the use also needs zoning approval.",
        titleEs: "Verifique el permiso policial de entretenimiento para locales de comida de Placentia",
        descEs:
          "Un restaurante, cafetería u otro local de refrigerios abierto al público con entretenimiento cubierto debe consultar el permiso del jefe de Policía. Revise las excepciones, incluido un baile amparado por un permiso vigente, y consulte si también se necesita aprobación de zonificación.",
        links: ["https://ecode360.com/42699084", "https://www.placentia.org/m/faq?cat=36"],
      },
      {
        city: "Ventura",
        county: "Ventura",
        isCounty: true,
        category: "permit",
        title: "Check Ventura County’s regulatory license for dance halls",
        description:
          "For a covered dance hall in unincorporated Ventura County, confirm the regulatory business license with the Sheriff’s Office. It is distinct from the county business tax certificate and from permits issued by an incorporated city.",
        titleEs: "Verifique la licencia regulatoria para salones de baile del Condado de Ventura",
        descEs:
          "Para un salón de baile cubierto en una zona no incorporada del Condado de Ventura, confirme la licencia comercial regulatoria con la Oficina del Sheriff. Es distinta del certificado de impuesto comercial del condado y de los permisos de las ciudades incorporadas.",
        links: [
          "https://businessforward.venturacounty.gov/wp-content/uploads/2023/10/Ventura-County-Business-Start-Up-Guide_EDC.pdf#page=7",
          "https://library.municode.com/ca/ventura_county/codes/code_of_ordinances?nodeId=DIV2BUTACELI",
        ],
      },
      {
        city: "Norwalk",
        county: "Los Angeles",
        isCounty: false,
        category: "permit",
        title: "Check Norwalk’s amusement and entertainment permit for food-service venues",
        description:
          "For covered entertainment where food or drinks are served for consumption on site, apply to the city at least 10 days before first offering it. The permit expires one year after issuance. Established venue entertainment is distinct from the special-event permit; public dancing has its own chapter.",
        titleEs: "Verifique el permiso de espectáculos y entretenimiento para locales de comida de Norwalk",
        descEs:
          "Para entretenimiento cubierto donde se sirven alimentos o bebidas para consumo en el local, presente la solicitud al menos 10 días antes de ofrecerlo por primera vez. El permiso vence un año después de emitirse. No es el permiso de eventos especiales; el baile público tiene su propio capítulo.",
        links: [
          "https://ecode360.com/43486437",
          "https://ecode360.com/43486865",
          "https://ecode360.com/43487153",
        ],
      },
      {
        city: "Norco",
        county: "Riverside",
        isCounty: false,
        category: "permit",
        title: "Check Norco’s entertainment permit for food and beverage venues",
        description:
          "File a written application with the city manager for covered live entertainment at a public venue offering food or drinks, even if refreshments are free. The code excludes ordinary recorded playback, qualifying private clubs and entertainment consisting solely of a pianist.",
        titleEs: "Verifique el permiso de entretenimiento para locales de comida y bebida de Norco",
        descEs:
          "Presente una solicitud por escrito al administrador municipal para entretenimiento en vivo cubierto en un local público que ofrezca comida o bebida, incluso si es gratis. El código excluye las grabaciones habituales, ciertos clubes privados y el entretenimiento ofrecido únicamente por un pianista.",
        links: ["https://ecode360.com/48446477"],
      },
    ];
    it.each(rows)("checks the entertainment route: $title", (r) => {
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
        category: r.category,
        jurisdiction: r.isCounty ? "county" : "city",
      });
      expect(i?.url).toEqual(expect.arrayContaining(r.links));
      expect(itemFor({ ...p, activities: ["event-venue"] })?.description).toBe(r.description);
      expect(localizeText(i?.title ?? "", es)).toBe(r.titleEs);
      expect(localizeText(i?.description ?? "", es)).toBe(r.descEs);
      expect(itemFor({ ...p, inUnincorporatedArea: !r.isCounty })).toBeUndefined();
      expect(itemFor({ ...p, city: "Irvine", county: "Orange" })).toBeUndefined();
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
  } // california-entertainment-284.test.ts
  {
    const rows = [
      {
        city: "Alhambra",
        county: "Los Angeles",
        isCounty: false,
        category: "permit",
        title: "Check Alhambra’s live entertainment zoning standards",
        description:
          "Accessory live entertainment must stay indoors with doors and windows closed, during normal business hours, and inaudible outside. Obtain conditional use approval if the activity does not meet those standards.",
        titleEs: "Verifique las normas de entretenimiento en vivo de Alhambra",
        descEs:
          "El entretenimiento en vivo accesorio debe realizarse dentro del local, con puertas y ventanas cerradas, durante el horario normal y sin oírse desde fuera. Si no cumple las normas, obtenga un permiso de uso condicional.",
        links: ["https://codelibrary.amlegal.com/codes/alhambra/latest/alhambra_ca/0-0-0-138212"],
      },
      {
        city: "Bell Gardens",
        county: "Los Angeles",
        isCounty: false,
        category: "permit",
        title: "Check Bell Gardens’ conditional use permit for dancing",
        description:
          "Apply through Community Development before offering a covered public, cabaret, club or teenage dance. Regular dance instruction is excluded, but a dance school hosting a public dance outside its regular classes is not covered by that exemption.",
        titleEs: "Verifique el permiso de uso condicional para bailes de Bell Gardens",
        descEs:
          "Presente la solicitud ante Desarrollo Comunitario antes de ofrecer un baile público, de cabaré, de club o juvenil cubierto. La enseñanza habitual está exenta, pero no el baile público que una escuela organice fuera de sus clases regulares.",
        links: ["https://ecode360.com/48051989"],
      },
      {
        city: "National City",
        county: "San Diego",
        isCounty: false,
        category: "permit",
        title: "Check National City’s zoning approval for expanded live entertainment",
        description:
          "Where the zone allows live entertainment, additional performers, dancing, audience participation or karaoke can require a conditional use permit. Check whether the resolution for an alcohol-sales permit already authorizes the proposed entertainment; alcohol permission alone is not sufficient.",
        titleEs: "Verifique la aprobación de zonificación para ampliar el entretenimiento en National City",
        descEs:
          "Donde la zona admite entretenimiento en vivo, más artistas, baile, participación del público o karaoke pueden requerir un permiso de uso condicional. Verifique si la resolución del permiso de venta de alcohol ya autoriza el entretenimiento propuesto; el permiso de alcohol por sí solo no basta.",
        links: [
          "https://library.municode.com/ca/national_city/codes/code_of_ordinances?nodeId=CD_ORD_TIT18ZO_DIV3SPUS_CH18.30SPUSRE",
        ],
      },
      {
        city: "San Bernardino",
        county: "San Bernardino",
        isCounty: false,
        category: "permit",
        title: "Check San Bernardino’s dine-and-dance or live entertainment permit",
        description:
          "Use the city Business Registration permit route for a covered dine-and-dance or live entertainment operation. This permit review is separate from getting the city’s ordinary business registration certificate.",
        titleEs: "Verifique el permiso de baile o entretenimiento en vivo de San Bernardino",
        descEs:
          "Consulte el trámite de permisos del Registro Comercial para una operación cubierta de baile con servicio de comidas o entretenimiento en vivo. Esta revisión es distinta de obtener el certificado municipal de registro comercial ordinario.",
        links: ["https://insidesb.sanbernardino.gov/655/Business-Registration"],
      },
      {
        city: "Hawthorne",
        county: "Los Angeles",
        isCounty: false,
        category: "permit",
        title: "Check Hawthorne’s dancing and entertainment permits",
        description:
          "Hawthorne distinguishes public dancing at venues serving alcohol from other covered entertainment. For public dancing with alcohol service, check the separate dine-and-dance restaurant approval and its eligibility conditions; do not assume a general entertainment permit authorizes patron dancing.",
        titleEs: "Verifique los permisos de baile y entretenimiento de Hawthorne",
        descEs:
          "Hawthorne distingue el baile público en locales que sirven alcohol de otros espectáculos cubiertos. En esos locales, consulte el permiso separado para restaurantes con baile y sus requisitos; no suponga que un permiso general de entretenimiento autoriza el baile de clientes.",
        links: ["https://ecode360.com/42638909"],
      },
      {
        city: "Lawndale",
        county: "Los Angeles",
        isCounty: false,
        category: "permit",
        title: "Check Lawndale’s live entertainment permit",
        description:
          "For covered live entertainment at a place open to the public, check the City’s live entertainment permit. The definition can include a DJ who also entertains vocally; check the chapter’s exemptions before assuming ordinary playback and a live performance follow the same rules.",
        titleEs: "Verifique el permiso de entretenimiento en vivo de Lawndale",
        descEs:
          "Para entretenimiento en vivo cubierto en un local abierto al público, consulte el permiso municipal. La definición puede incluir a un DJ que también actúa como locutor; revise las exenciones antes de tratar igual la reproducción de música y una actuación en vivo.",
        links: ["https://ecode360.com/43970438"],
      },
      {
        city: "Hermosa Beach",
        county: "Los Angeles",
        isCounty: false,
        category: "permit",
        title: "Check Hermosa Beach’s limited live entertainment permit",
        description:
          "For low-impact accessory entertainment at an established business, check the Limited Live Entertainment Permit. The limited route covers at most two amplified performers and has zoning and operating conditions. Qualifying unamplified background music is treated separately.",
        titleEs: "Verifique el permiso de entretenimiento en vivo limitado de Hermosa Beach",
        descEs:
          "Para entretenimiento accesorio de bajo impacto en un negocio establecido, consulte el permiso limitado. Admite como máximo dos artistas con amplificación y tiene condiciones de zonificación y operación. La música ambiental sin amplificación que cumpla los requisitos se trata por separado.",
        links: [
          "https://online.encodeplus.com/regs/hermosabeach-ca/doc-view.aspx?ajax=0&pn=0&secid=2111",
          "https://www.hermosabeach.gov/our-government/community-development/applications-forms-handouts",
        ],
      },
      {
        city: "El Segundo",
        county: "Los Angeles",
        isCounty: false,
        category: "permit",
        title: "Check El Segundo’s entertainment permit",
        description:
          "Check the entertainment permit for covered entertainment or dancing at public premises or a private club. The code provides specified exceptions, including bona fide nonprofit organizations. Use the city permit hub rather than assuming that a business tax certificate grants entertainment approval.",
        titleEs: "Verifique el permiso de entretenimiento de El Segundo",
        descEs:
          "Consulte el permiso para entretenimiento o baile cubierto en un local abierto al público o club privado. El código prevé excepciones, entre ellas las organizaciones genuinamente sin fines de lucro. Use el portal municipal de permisos; el certificado tributario comercial no autoriza por sí solo el entretenimiento.",
        links: ["https://codelibrary.amlegal.com/codes/elsegundoca/latest/elsegundo_ca/0-0-0-2087"],
      },
      {
        city: "Torrance",
        county: "Los Angeles",
        isCounty: false,
        category: "permit",
        title: "Check Torrance’s permit for live entertainment",
        description:
          "Covered live entertainment in a public venue requires approval from the License Review Board. The board reviews venue suitability and applicable zoning conditions; changes to the approved type of entertainment are addressed by a separate provision.",
        titleEs: "Verifique el permiso de entretenimiento en vivo de Torrance",
        descEs:
          "El entretenimiento en vivo cubierto en un local público requiere aprobación de la Junta de Revisión de Licencias. La Junta evalúa la idoneidad del local y las condiciones de zonificación. Una disposición separada regula los cambios al tipo de entretenimiento aprobado.",
        links: ["https://ecode360.com/51571725"],
      },
      {
        city: "Redondo Beach",
        county: "Los Angeles",
        isCounty: false,
        category: "permit",
        title: "Choose Redondo Beach’s entertainment permit route",
        description:
          "Check which of the city’s two entertainment permit levels applies before offering covered entertainment. Certain short events use a separate temporary-use permit instead, and patron dancing can be subject to a different chapter.",
        titleEs: "Elija el trámite de permiso de entretenimiento de Redondo Beach",
        descEs:
          "Verifique cuál de los dos niveles de permiso corresponde antes de ofrecer entretenimiento cubierto. Algunos eventos breves tienen un permiso de uso temporal separado y el baile de clientes puede quedar sujeto a otro capítulo.",
        links: ["https://ecode360.com/42650901", "https://ecode360.com/42650928"],
      },
    ];
    it.each(rows)("checks the entertainment route: $title", (r) => {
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
        category: r.category,
        jurisdiction: r.isCounty ? "county" : "city",
      });
      expect(i?.url).toEqual(expect.arrayContaining(r.links));
      expect(itemFor({ ...p, activities: ["event-venue"] })?.description).toBe(r.description);
      expect(localizeText(i?.title ?? "", es)).toBe(r.titleEs);
      expect(localizeText(i?.description ?? "", es)).toBe(r.descEs);
      expect(itemFor({ ...p, inUnincorporatedArea: !r.isCounty })).toBeUndefined();
      expect(itemFor({ ...p, city: "Irvine", county: "Orange" })).toBeUndefined();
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
  } // california-entertainment-285.test.ts
  {
    const rows = [
      {
        city: "Redwood City",
        county: "San Mateo",
        isCounty: false,
        category: "permit",
        title: "Check Redwood City’s public dance permits",
        description:
          "For covered public dancing, use the Police Department’s dance permit process. The city offers a public dance permit and a yearly public dance permit; use the yearly route when appropriate for recurring patron dancing.",
        titleEs: "Verifique los permisos para bailes públicos de Redwood City",
        descEs:
          "Para bailes públicos cubiertos, consulte el trámite policial. La ciudad ofrece un permiso para bailes públicos y otro anual; use la vía anual cuando corresponda para bailes recurrentes de clientes.",
        links: ["https://www.redwoodcity.org/departments/police-department/information/dance-permit"],
      },
      {
        city: "El Monte",
        county: "Los Angeles",
        isCounty: false,
        category: "permit",
        title: "Check El Monte’s yearly live entertainment permit",
        description:
          "Use the yearly live entertainment packet for covered recurring entertainment rather than the grand-opening packet. The city lists a separate cabaret dance application if patrons will dance.",
        titleEs: "Verifique el permiso anual de entretenimiento en vivo de El Monte",
        descEs:
          "Use el formulario anual para entretenimiento recurrente cubierto, no el de inauguración. La ciudad publica una solicitud separada para bailes de cabaré si los clientes van a bailar.",
        links: [
          "https://www.elmonteca.gov/DocumentCenter/View/2519/Live-Entertainment-Yearly",
          "https://www.ci.el-monte.ca.us/569/Business-Permits",
        ],
      },
      {
        city: "La Puente",
        county: "Los Angeles",
        isCounty: false,
        category: "permit",
        title: "Check La Puente’s entertainment permit classification",
        description:
          "Check the applicable entertainment permit class before offering covered music or entertainment. The code distinguishes the classes and includes exceptions; a dance may also fall under a separate business permit provision.",
        titleEs: "Verifique la categoría del permiso de entretenimiento de La Puente",
        descEs:
          "Consulte la categoría del permiso antes de ofrecer música o entretenimiento cubierto. El código distingue las categorías e incluye excepciones; un baile puede estar sujeto además a una disposición separada de permisos comerciales.",
        links: [
          "https://codelibrary.amlegal.com/codes/lapuente/latest/lapuente_ca/0-0-0-21881",
          "https://codelibrary.amlegal.com/codes/lapuente/latest/lapuente_ca/0-0-0-21058",
        ],
      },
      {
        city: "San Dimas",
        county: "Los Angeles",
        isCounty: false,
        category: "permit",
        title: "Check San Dimas’s entertainment permit route",
        description:
          "For covered entertainment in a restaurant, hotel, café, club or dance hall, check the city’s Entertainment Permit License. The municipal code also treats activities such as public dances separately; confirm the route before opening.",
        titleEs: "Verifique el permiso de entretenimiento de San Dimas",
        descEs:
          "Para entretenimiento cubierto en un restaurante, hotel, café, club o salón de baile, consulte la licencia municipal de entretenimiento. El código también trata por separado actividades como los bailes públicos; confirme el trámite antes de abrir.",
        links: [
          "https://ecode360.com/43683783",
          "https://files.sandimasca.gov/departments/community_development/planning_division/applications.php",
        ],
      },
      {
        city: "San Bruno",
        county: "San Mateo",
        isCounty: false,
        category: "permit",
        title: "Check San Bruno’s use approval for recurring entertainment",
        description:
          "For covered permanent public dancing or entertainment, review the city zoning use permit and police licensing requirements. The short-event route allows up to three events of up to three days each in a year and does not cover an ongoing venue.",
        titleEs: "Verifique la aprobación de uso para entretenimiento recurrente en San Bruno",
        descEs:
          "Para baile público o entretenimiento permanente cubierto, revise el permiso de uso y las licencias policiales. El trámite de eventos breves permite hasta tres eventos de hasta tres días cada uno en un año; no cubre un local permanente.",
        links: ["https://ecode360.com/44259331", "https://ecode360.com/44248641"],
      },
      {
        city: "Daly City",
        county: "San Mateo",
        isCounty: false,
        category: "permit",
        title: "Check Daly City’s specialty dance or cabaret permit",
        description:
          "The city lists dance and cabaret as specialty permits separate from ordinary online business licensing. For a covered operation, use the city’s specialty permit process; the business guide describes an in-person application route.",
        titleEs: "Verifique el permiso especial de baile o cabaré de Daly City",
        descEs:
          "La ciudad distingue los permisos de baile y cabaré de la licencia comercial ordinaria en línea. Para una actividad cubierta, siga el trámite de permisos especiales; la guía municipal indica cómo presentar la solicitud en persona.",
        links: ["https://www.dalycity.org/DocumentCenter/View/7919/FAQ--General-New-Applicant#page=3"],
      },
      {
        city: "South San Francisco",
        county: "San Mateo",
        isCounty: false,
        category: "permit",
        title: "Check South San Francisco’s conditional use permit for live entertainment",
        description:
          "The city requires conditional use approval for commercial uses with live entertainment. A temporary approval for an event is separate and does not authorize ongoing performances at a business.",
        titleEs: "Verifique el permiso de uso condicional para entretenimiento en South San Francisco",
        descEs:
          "La ciudad exige aprobación de uso condicional para usos comerciales con entretenimiento en vivo. La aprobación temporal de un evento es distinta y no autoriza actuaciones habituales en el negocio.",
        links: ["https://ecode360.com/43454316"],
      },
      {
        city: "Chino Hills",
        county: "San Bernardino",
        isCounty: false,
        category: "permit",
        title: "Check Chino Hills’ zoning standards for entertainment venues",
        description:
          "If the business will offer dancing, music or similar entertainment, check the standards for the property’s commercial or mixed-use district, including noise limits. Ask Planning which type of approval applies to the proposed use and site.",
        titleEs: "Verifique las normas de zonificación para locales de entretenimiento de Chino Hills",
        descEs:
          "Si el negocio ofrecerá baile, música o entretenimiento similar, consulte las normas del distrito comercial o mixto de la propiedad, incluidos los límites de ruido. Confirme con Planificación qué aprobación corresponde al uso y al local.",
        links: [
          "https://www.chinohills.org/114/Municipal-Code",
          "https://chinohills.org/DocumentCenter/View/28543/Chino-Hills---General-Plan-Update-Draft-SPEIR#page=466",
        ],
      },
      {
        city: "Manhattan Beach",
        county: "Los Angeles",
        isCounty: false,
        category: "permit",
        title: "Check Manhattan Beach’s entertainment permit",
        description:
          "Use the city’s Entertainment Permit application for covered café entertainment or dancing. Check with Planning about the permit class and whether amplified sound or a change to existing use conditions requires separate approval.",
        titleEs: "Verifique el permiso de entretenimiento de Manhattan Beach",
        descEs:
          "Use la solicitud municipal para entretenimiento cubierto en cafés o para bailes. Consulte con Planificación la categoría del permiso y si el sonido amplificado o un cambio en las condiciones del uso requiere una aprobación separada.",
        links: [
          "https://manhattanbeach.legistar.com/LegislationDetail.aspx?FullText=1&GUID=B1AF9A94-70BD-42EA-906D-28C7EBDF771A&ID=6631904",
        ],
      },
      {
        city: "Gardena",
        county: "Los Angeles",
        isCounty: false,
        category: "permit",
        title: "Check Gardena’s city entertainment permit",
        description:
          "Obtain the city entertainment permit before offering covered entertainment on business premises. If dancing is the principal use of the premises, check the city’s separate dance hall permit provisions.",
        titleEs: "Verifique el permiso municipal de entretenimiento de Gardena",
        descEs:
          "Obtenga el permiso municipal antes de ofrecer entretenimiento cubierto en el negocio. Si el baile es el uso principal del local, consulte las disposiciones separadas sobre salones de baile.",
        links: ["https://ecode360.com/48202639", "https://ecode360.com/48201873"],
      },
    ];
    it.each(rows)("checks the entertainment route: $title", (r) => {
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
        category: r.category,
        jurisdiction: r.isCounty ? "county" : "city",
      });
      expect(i?.url).toEqual(expect.arrayContaining(r.links));
      expect(itemFor({ ...p, activities: ["event-venue"] })?.description).toBe(r.description);
      expect(localizeText(i?.title ?? "", es)).toBe(r.titleEs);
      expect(localizeText(i?.description ?? "", es)).toBe(r.descEs);
      expect(itemFor({ ...p, inUnincorporatedArea: !r.isCounty })).toBeUndefined();
      expect(itemFor({ ...p, city: "Irvine", county: "Orange" })).toBeUndefined();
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
