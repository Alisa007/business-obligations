import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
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
