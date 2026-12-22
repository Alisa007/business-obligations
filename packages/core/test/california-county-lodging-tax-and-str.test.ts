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

it.each([
  ["Del Norte", "Gasquet", "10%", "último día hábil", "10.5%"],
  ["Glenn", "Hamilton City", "5%", "período menor", "0.5%"],
  ["Humboldt", "McKinleyville", "12%", "campamentos privados", "10.5%"],
  ["Inyo", "Lone Pine", "12%", "período menor", "1%"],
  ["Kern", "Rosamond", "6%", "certificado", "1.5%"],
  ["Lake", "Kelseyville", "9%", "plazos distintos", "0.5%"],
  ["Mendocino", "Mendocino", "10%", "sin saldo", "1.5%"],
  ["Merced", "Delhi", "10%", "primer día", "1.5%"],
  ["Mono", "Lee Vining", "15%", "30 días", undefined],
  ["San Benito", "Tres Pinos", "12%", "último día hábil", "1%"],
  ["Amador", "Pioneer", "10%", "aun sin saldo", undefined],
  ["Calaveras", "Arnold", "12%", "período menor", undefined],
  ["Contra Costa", "Kensington", "10%", "administrador fiscal", undefined],
  ["El Dorado", "Pollock Pines", "10%", "solo en la zona no incorporada de Tahoe", undefined],
  ["Napa", "Angwin", "13%", "cargo turístico separado de 2%", undefined],
  ["Nevada", "Penn Valley", "10%", "cargos no reembolsables", undefined],
  ["San Luis Obispo", "Cambria", "9%", "dentro de los tres días", undefined],
  ["San Mateo", "Pescadero", "10%", "antes del último día", undefined],
  ["Shasta", "Burney", "10%", "copia impresa", "1.5%"],
  ["Sutter", "Sutter", "10%", "30 días", undefined],
] as const)(
  "keeps the scoped %s lodging return, bilingual filing terms and unassigned calendar",
  (county, city, rate, phrase, interest) => {
    const profile: BusinessProfile = { ...base, county, city, activities: ["lodging"], naics: "721110" };
    const isReturn = (entry: ReturnType<typeof evaluate>["items"][number]) =>
      entry.obligationType === "lodging_tax" && entry.category === "filing";
    const plan = evaluate(profile, { asOf });
    const returns = plan.items.filter(isReturn);
    expect(returns).toHaveLength(1);
    const [item] = returns;
    expect(item?.description).toContain(rate);
    const esItem = localize(plan, es).items.find((entry) => entry.id === item?.id);
    expect(esItem?.description).toContain(phrase);
    expect(item?.url?.length).toBeGreaterThan(0);
    if (interest) {
      expect(item?.penalty?.note).toContain(interest);
      expect(esItem?.penalty?.note).toContain(interest);
    }
    expect(
      evaluate({ ...profile, inUnincorporatedArea: false }, { asOf }).items.some((x) => x.id === item?.id),
    ).toBe(false);
    expect(
      evaluate({ ...profile, activities: [], naics: "541511" }, { asOf }).items.some(
        (x) => x.id === item?.id,
      ),
    ).toBe(false);
    const calendar = buildCalendar(profile, { from: "2027-01-01", to: "2027-12-31" });
    expect(calendar.events.some((event) => event.title === item?.title)).toBe(false);
  },
);

it("keeps Napa’s prohibited residential rental path separate from approved lodging tax", () => {
  const profile: BusinessProfile = {
    ...base,
    county: "Napa",
    city: "Angwin",
    activities: ["short-term-residential-rental"],
  };
  const plan = evaluate(profile, { asOf });
  expect(plan.items.some((entry) => entry.title.includes("residential rental prohibition"))).toBe(true);
  expect(plan.items.some((entry) => entry.title === "File the Napa County lodging tax return")).toBe(false);
});
