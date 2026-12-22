import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile, type ComplianceItem } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-22";
const year = { from: "2027-01-01", to: "2027-12-31" };
function profile(
  city: string,
  county = "Los Angeles",
  extra: Partial<BusinessProfile> = {},
): BusinessProfile {
  return {
    state: "CA",
    county,
    city,
    isFormed: true,
    entityType: "llc",
    inUnincorporatedArea: false,
    ...extra,
  };
}
function field(item: ComplianceItem | undefined, key: string) {
  if (key === "penalty") {
    return item?.penalty?.note;
  }
  if (key === "cost") {
    return item?.cost.note;
  }
  return item?.description;
}
it.each([
  [
    "La Verne",
    "Renew La Verne’s ordinary business license tax on January 1",
    "penalty",
    ["5%", "50%"],
    "final de cada mes",
  ],
  ["El Monte", "Renew El Monte business license", "penalty", ["$15 or 10%", "$35 or 100%"], "mes o fracción"],
  ["El Monte", "Renew El Monte business license", "cost", ["$4 state"], "$4 estatales"],
  ["El Monte", "Renew El Monte business license", "description", ["4:30 p.m.", "30th day"], "4:30 p. m."],
  [
    "Irwindale",
    "Check Irwindale’s occupancy permit before licensing",
    "description",
    ["July 1–June 30", "prorated quarterly", "45 days"],
    "30 de junio",
  ],
  [
    "Glendora",
    "Check Glendora’s anniversary-month business tax renewal",
    "cost",
    ["exceeds $250", "equal quarterly", "10%"],
    "cuotas trimestrales iguales",
  ],
  [
    "Artesia",
    "Obtain and renew an Artesia business license",
    "penalty",
    ["15%", "each additional 30 days"],
    "30 días adicionales",
  ],
  [
    "Cerritos",
    "Pay and renew an existing Cerritos business license in the city portal",
    "penalty",
    ["first day of each month", "100%"],
    "primer día de cada mes",
  ],
  [
    "Cerritos",
    "Pay and renew an existing Cerritos business license in the city portal",
    "description",
    ["expires", "notice is a reminder"],
    "es un recordatorio",
  ],
  [
    "Carson",
    "Check Carson’s business license renewal month",
    "penalty",
    ["second business day", "second month", "third month", "50%"],
    "tercer mes",
  ],
  [
    "San Dimas",
    "Renew San Dimas’ ordinary business license on its anniversary",
    "penalty",
    ["10%", "every 30 days"],
    "por cada 30 días",
  ],
] as const)("provides scoped bilingual guidance for %s (%s, %s)", (city, title, key, facts, translation) => {
  const result = evaluate(profile(city), { asOf });
  const item = result.items.find((entry) => entry.title === title);
  for (const fact of facts) {
    expect(field(item, key)).toContain(fact);
  }
  expect(
    field(
      localize(result, es).items.find((entry) => entry.id === item?.id),
      key,
    ),
  ).toContain(translation);
});

it("calendars January 1, not December 31 or the penalty cutoff, for ordinary Artesia renewal", () => {
  const events = buildCalendar(profile("Artesia"), year).events.filter(
    (event) => event.title === "Obtain and renew an Artesia business license",
  );
  expect(events).toHaveLength(1);
  expect(toICS(events)).toContain("20270101");
  expect(toICS(events)).not.toContain("20271231");
});

it.each(["Irwindale", "Glendora", "Cerritos"] as const)(
  "does not infer a city-wide annual payment date for %s",
  (city) => {
    const p = profile(city);
    const item = evaluate(p, { asOf }).items.find(
      (row) =>
        row.category !== "permit" &&
        (row.title.includes("anniversary-month business tax") ||
          row.title.includes("occupancy permit before licensing") ||
          row.title.includes("renew an existing Cerritos business license")),
    );
    expect(item).toBeDefined();
    expect(buildCalendar(p, year).events.some((event) => event.title === item?.title)).toBe(false);
  },
);

it("limits Alameda County annual penalties to its unincorporated license", () => {
  const name = "Obtain the Alameda County business license";
  const outsideCity = evaluate(profile("Castro Valley", "Alameda", { inUnincorporatedArea: true }), { asOf });
  const item = outsideCity.items.find((row) => row.title === name);
  expect(item?.penalty?.note).toContain("5 p.m. March 31");
  expect(item?.penalty?.note).toContain("1.5%");
  expect(localize(outsideCity, es).items.find((row) => row.id === item?.id)?.penalty?.note).toContain(
    "1 de abril",
  );
  expect(evaluate(profile("Berkeley", "Alameda"), { asOf }).items.some((row) => row.title === name)).toBe(
    false,
  );
});

it("adds Santa Cruz lodging penalties without changing quarterly dates or scope", () => {
  const p = profile("Aptos", "Santa Cruz", {
    activities: ["lodging"],
    naics: "721110",
    inUnincorporatedArea: true,
  });
  const title = "File the Santa Cruz County transient occupancy tax return";
  const result = evaluate(p, { asOf });
  const item = result.items.find((row) => row.title === title);
  expect(item?.penalty?.note).toContain("another 15% if still unpaid after 30 days");
  expect(item?.penalty?.note).toContain("1.5% of the unpaid tax per month or fraction");
  expect(localize(result, es).items.find((row) => row.id === item?.id)?.penalty?.note).toContain(
    "1.5% por mes o fracción",
  );
  const dates = toICS(buildCalendar(p, year).events.filter((event) => event.title === title));
  for (const day of ["20270131", "20270430", "20270731", "20271031"]) {
    expect(dates).toContain(day);
  }
  expect(
    evaluate({ ...p, city: "Santa Cruz", inUnincorporatedArea: false }, { asOf }).items.some(
      (row) => row.title === title,
    ),
  ).toBe(false);
  expect(
    evaluate({ ...p, activities: [], naics: "541511" }, { asOf }).items.some((row) => row.title === title),
  ).toBe(false);
});
