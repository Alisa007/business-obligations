import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-19";
const base = { state: "CA", entityType: "llc", isFormed: true, inUnincorporatedArea: true } as const;
const cases: [Partial<BusinessProfile>, RegExp, RegExp, string, Partial<BusinessProfile>][] = [
  [
    { county: "Sonoma", city: "Santa Rosa", inUnincorporatedArea: false, activities: ["air-emissions"] },
    /Look up the facility address.*Bay Area/,
    /Busque el domicilio.*Bahía/,
    "nosocoair.ca.gov/frequently-asked-questions",
    { activities: ["event-organizer"] },
  ],
  [
    {
      county: "San Luis Obispo",
      city: "San Luis Obispo",
      inUnincorporatedArea: false,
      activities: ["commercial-generator"],
    },
    /supplements.*\$421.*separate/,
    /anexos.*\$421.*aparte/,
    "slocleanair.org/library/download-forms",
    { activities: ["event-organizer"] },
  ],
  [
    {
      county: "Santa Barbara",
      city: "Santa Barbara",
      inUnincorporatedArea: false,
      activities: ["air-emissions"],
    },
    /APCD-01.*application complete/,
    /APCD-01.*completa/,
    "sbcapcd.org/permit-applications",
    { activities: ["event-organizer"] },
  ],
  [
    { county: "Glenn", city: "Willows", inUnincorporatedArea: false, activities: ["air-emissions"] },
    /within 30 days.*not permit approval.*two years/,
    /30 días.*No es una aprobación.*dos años/,
    "district-regulations-forms",
    { activities: ["event-organizer"] },
  ],
  [
    { county: "Kings", city: "Hanford", inUnincorporatedArea: false, naics: "457110" },
    /Valley Air District general application.*equipment forms/,
    /formulario general.*formularios por equipo/,
    "valleyair.org/permitting/application-forms",
    { naics: "541110" },
  ],
  [
    { county: "Placer", city: "Rocklin", inUnincorporatedArea: false, homeBased: false },
    /get city approval before opening/,
    /aprobación municipal antes de abrir/,
    "rocklin.ca.gov/355/",
    { homeBased: true },
  ],
  [
    { county: "Mariposa", city: "Fish Camp", homeBased: true },
    /Coulterville, Fish Camp and Wawona.*allowed by permit.*rural home industry/,
    /Coulterville, Fish Camp y Wawona.*requiere permiso.*actividad rural/,
    "mariposacounty.gov/1483",
    { homeBased: false },
  ],
  [
    { county: "Mariposa", city: "Fish Camp", activities: ["lodging"] },
    /File monthly, even with no rentals.*12%.*1\.5%/,
    /cada mes, aun sin alquileres.*12%.*1\.5%/,
    "mariposacounty.gov/316",
    { activities: ["event-organizer"] },
  ],
  [
    { county: "Mariposa", city: "Fish Camp", activities: ["lodging"] },
    /County Planning for the certificate before renting.*inspections/,
    /certificado a Planificación.*antes de alquilar.*inspecciones/,
    "mariposacounty.gov/716",
    { activities: ["event-organizer"] },
  ],
  [
    { county: "Trinity", city: "Weaverville", activities: ["lodging"] },
    /zero receipts.*5%.*next business day.*4 p\.m\./,
    /aun sin ingresos.*5%.*día hábil/,
    "TOT-Qrtrly-Return",
    { activities: ["event-organizer"] },
  ],
];
it.each(cases)("serves the verified local pathway in %j", (location, detail, spanish, source, unrelated) => {
  const profile = { ...base, ...location };
  const plan = evaluate(profile, { asOf });
  const item = plan.items.find((p) => detail.test(p.description ?? ""));
  expect(item?.url).toContainEqual(expect.stringContaining(source));
  expect(
    localize(plan, es).items.find((p) => p.title !== item?.title && spanish.test(p.description ?? "")),
  ).toBeDefined();
  const other = evaluate({ ...profile, ...unrelated }, { asOf });
  expect(other.items.some((p) => detail.test(p.description ?? ""))).toBe(false);
  const calendar = buildCalendar(profile, { from: asOf, to: "2027-12-31" });
  expect(calendar.events.some((e) => e.title === item?.title)).toBe(false);
  expect(toICS(calendar.events)).toContain("BEGIN:VCALENDAR");
});
