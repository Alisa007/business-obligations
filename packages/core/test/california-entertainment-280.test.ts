import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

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
