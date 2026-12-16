import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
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
    links: ["https://elkgrove.gov/business-license/types-business-licenses", "https://ecode360.com/50234124"],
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
