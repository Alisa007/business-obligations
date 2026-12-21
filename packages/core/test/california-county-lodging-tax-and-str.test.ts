import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-19";
const base = { state: "CA", entityType: "llc", isFormed: true, inUnincorporatedArea: true } as const;
const cases = [
  ["Alpine", "Markleeville", "lodging", /14%.*worksheet/, /14%.*hoja/, "Quarterly-Return-Worksheet"],
  [
    "Alpine",
    "Markleeville",
    "short-term-rental",
    /five nights.*three guests/,
    /cinco noches.*tres huéspedes/,
    "STR-Code-update_BOS-approved",
  ],
  ["Colusa", "Arbuckle", "lodging", /4%.*shorter period/, /4%.*período menor/, "ecode360.com/50854004"],
  ["Glenn", "Hamilton City", "lodging", /5%.*shorter period/, /5%.*período menor/, "Title%2004.pdf"],
  [
    "Lake",
    "Kelseyville",
    "lodging",
    /9%.*2\.5%.*different due dates/,
    /9%.*2\.5%.*plazos distintos/,
    "TOT-Form--TOT-TID-Joint-Return",
  ],
  [
    "Lassen",
    "Westwood",
    "lodging",
    /10%.*last day of the month/,
    /10%.*último día del mes/,
    "ecode360.com/43545340",
  ],
  [
    "Sierra",
    "Downieville",
    "lodging",
    /12\.5%.*camping.*quarterly even at zero/,
    /12\.5%.*campamentos.*aun sin saldo/,
    "Transient-Occupancy-Tax-TOT",
  ],
  [
    "Sierra",
    "Downieville",
    "vacation-rental",
    /\$345\.50.*\$183.*three years/,
    /\$345\.50.*\$183.*tres años/,
    "/685/Short-Term-Rentals",
  ],
  [
    "Tehama",
    "Los Molinos",
    "lodging",
    /8%.*booking platform remits/,
    /8%.*plataforma de reservas pague/,
    "transient-occupancy-tax-tot",
  ],
  [
    "Yuba",
    "Olivehurst",
    "short-term-rental",
    /annually.*10%.*assessment while.*inactive/,
    /cada año.*10%.*cargo turístico.*inactivo/,
    "treasurer_tax_collector/forms.php",
  ],
] as const;

it.each(cases)(
  "shows the documented %s obligation for %s (%s)",
  (county, city, activity, detail, spanish, source) => {
    const profile: BusinessProfile = { ...base, county, city, activities: [activity] };
    const plan = evaluate(profile, { asOf });
    const index = plan.items.findIndex((x) => detail.test(x.description ?? ""));
    expect(index).toBeGreaterThanOrEqual(0);
    const item = plan.items[index];
    expect(item?.url).toContainEqual(expect.stringContaining(source));
    expect(localize(plan, es).items[index]?.description).toMatch(spanish);
    for (const alternate of [
      { ...profile, inUnincorporatedArea: false },
      { ...profile, activities: ["event-organizer"] },
      ...(item?.obligationType === "zoning" ? [{ ...profile, activities: ["lodging"] }] : []),
    ]) {
      expect(evaluate(alternate, { asOf }).items.some((x) => detail.test(x.description ?? ""))).toBe(false);
    }
    const calendar = buildCalendar(profile, { from: asOf, to: "2027-12-31" });
    expect(calendar.events.some((x) => x.title === item?.title)).toBe(false);
    expect(toICS(calendar.events)).toContain("BEGIN:VCALENDAR");
  },
);
