import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-19";
const base = { state: "CA", entityType: "llc", isFormed: true, inUnincorporatedArea: false } as const;
const cases = [
  ["Butte", "Chico", /Form 200.*Form 221/, /formulario 200.*formulario 221/, "bcaqmd.org/stationary-sources"],
  [
    "Calaveras",
    "Angels Camp",
    /indemnification agreement.*exempt/,
    /indemnización.*exento/,
    "ema/Air-Pollution-Control",
  ],
  [
    "Colusa",
    "Williams",
    /in writing.*at most 90 days from startup/,
    /por escrito.*90 días.*arranque/,
    "17482",
  ],
  [
    "El Dorado",
    "Placerville",
    /replacement units.*one year.*renewed once/,
    /reemplazo.*un año.*una vez/,
    "Authority-to-Construct-Permits",
  ],
  [
    "Lake",
    "Lakeport",
    /does not pass to a new owner, location or piece of equipment/,
    /no pasa a otro dueño, lugar o equipo/,
    "LCAQMD-Rulebook-2025",
  ],
  [
    "Lassen",
    "Susanville",
    /each tank and dispensing system.*different vapor recovery/,
    /cada tanque y sistema dispensador.*recuperación de vapores/,
    "Gasoline-Dispensing-Facility",
  ],
  [
    "Mariposa",
    "Mariposa",
    /starts and finishes.*final inspection.*test data/,
    /empiece y termine.*inspección final.*datos de pruebas/,
    "40819",
  ],
  [
    "Placer",
    "Roseville",
    /online.*combustion engines and gasoline dispensing.*mail or hand-deliver/,
    /en línea.*motores de combustión y despacho de gasolina.*correo o en persona/,
    "1784/Stationary-Source-Applications",
  ],
  [
    "Shasta",
    "Redding",
    /each emissions unit or multi-component system.*1,000 feet/,
    /por unidad de emisiones.*1,000 pies/,
    "10374",
  ],
  [
    "Tehama",
    "Red Bluff",
    /Rule 2\.4 exemptions.*equipment.*also needs operating approval/,
    /Regla 2\.4.*equipo.*también necesita autorización/,
    "tehcoapcd.net/permits",
  ],
] as const;

it.each(cases)(
  "gives the %s district's specific stationary-source application steps",
  (county, city, detail, spanish, source) => {
    const profile: BusinessProfile = {
      ...base,
      county,
      city,
      inUnincorporatedArea: county === "Mariposa",
      activities: ["stationary-source"],
    };
    const plan = evaluate(profile, { asOf });
    const item = plan.items.find(
      (i) => i.obligationType === "air_permit" && detail.test(i.description ?? ""),
    );
    expect(item?.kind).toBe("prompt");
    expect(item?.url).toContainEqual(expect.stringContaining(source));
    expect(localize(plan, es).items.find((i) => i.id === item?.id)?.description).toMatch(spanish);
    const irrelevant = evaluate({ ...profile, activities: ["event-organizer"], naics: "5411" }, { asOf });
    expect(irrelevant.items.some((i) => i.title === item?.title)).toBe(false);
    const calendar = buildCalendar(profile, { from: asOf, to: "2027-12-31" });
    expect(calendar.events.some((i) => i.title === item?.title)).toBe(false);
    expect(toICS(calendar.events)).toContain("BEGIN:VCALENDAR");
  },
);

it.each(["447110", "457110"])("does not miss a Lassen gasoline business using NAICS %s", (naics) => {
  const plan = evaluate({ ...base, county: "Lassen", city: "Susanville", naics }, { asOf });
  expect(plan.items.find((i) => i.title.includes("stationary source in Lassen"))?.description).toMatch(
    /gasoline dispensing.*supplemental form/,
  );
});
