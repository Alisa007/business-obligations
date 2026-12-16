import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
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
