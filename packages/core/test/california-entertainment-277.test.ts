import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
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
