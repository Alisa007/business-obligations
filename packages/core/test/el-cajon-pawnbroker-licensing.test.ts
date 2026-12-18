import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const base: BusinessProfile = {
  state: "CA",
  county: "San Diego",
  city: "El Cajon",
  entityType: "llc",
  isFormed: true,
  inUnincorporatedArea: false,
};
const pawn: BusinessProfile = { ...base, activities: ["pawnbroker"] };
const cabaret = "Check El Cajon’s special operation license for cabarets and dance halls";
const ops = "Get the El Cajon special operation license and state pawnbroker license";
const city = "Get the El Cajon pawnbroker business license";
const zoning = "Get El Cajon zoning approval for a pawn shop";
const records = "Follow El Cajon pawn shop hours and daily reporting";
const ordinary = "Obtain and renew the El Cajon business license";
const facts = [
  [cabaret, "Renew yearly", "Renueve cada año", "44368183"],
  [cabaret, "within 10 days", "10 días", "44368183"],
  [ops, "city special operation license", "operación especial", "44368580"],
  [ops, "California pawnbroker credential", "licencia estatal", "oag.ca.gov"],
  [ops, "investigation only", "e investigación", "29523"],
  [zoning, "conditional use permit", "uso condicional", "44377234"],
  [zoning, "2,000 feet", "2,000 pies", "44377234"],
  [records, "8 a.m. to 9 p.m.", "8 a. m. a 9 p. m.", "44368580"],
  [records, "submit them daily", "preséntelos a diario", "44368580"],
  [city, "each calendar quarter", "trimestre calendario", "44368129"],
] as const;

it.each(facts)("shows the verified requirement in %s", (title, english, spanish, source) => {
  const profile: BusinessProfile = title === cabaret ? { ...base, activities: ["event-venue"] } : pawn;
  const plan = evaluate(profile, { asOf: "2026-12-18" });
  const item = plan.items.find((entry) => entry.title === title);
  const translated = localize(plan, es).items.find((entry) => entry.id === item?.id);
  if (title === ops) {
    expect(item?.cost.amount).toBe(505);
  }
  if (title === city) {
    expect(item?.cost.amount).toBe(30);
  }
  expect([item?.description, item?.cost.note].join(" ")).toContain(english);
  expect([translated?.description, translated?.cost.note].join(" ")).toContain(spanish);
  expect([item?.url].flat().some((url) => url?.includes(source))).toBe(true);
});

it("exports the pawn tax quarterly, without the ordinary annual due item or an inferred permit anniversary", () => {
  const range = { from: "2027-01-01", to: "2027-12-31" };
  const events = buildCalendar(pawn, range).events;
  expect(events.filter((entry) => entry.title === city).map((entry) => entry.date)).toEqual([
    "2027-01-01",
    "2027-04-01",
    "2027-07-01",
    "2027-10-01",
  ]);
  expect(events.some((entry) => entry.title === ordinary || entry.title === ops)).toBe(false);
  expect(toICS(events.filter((entry) => entry.title === city))).toContain("DTSTART;VALUE=DATE:20270401");
  expect(
    buildCalendar(base, range)
      .events.filter((entry) => entry.title === ordinary)
      .map((entry) => entry.date),
  ).toEqual(["2027-01-01"]);
  expect(evaluate(base).items.some((entry) => entry.title === city)).toBe(false);
  expect(evaluate({ ...pawn, city: "La Mesa" }).items.some((entry) => entry.title === city)).toBe(false);
  expect(evaluate({ ...pawn, inUnincorporatedArea: true }).items.some((entry) => entry.title === city)).toBe(
    false,
  );
});
