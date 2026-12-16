import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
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
      "https://www.manhattanbeach.gov/departments/community-development/planning-zoning/permits-forms-and-handouts",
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
