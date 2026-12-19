import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-19";
const profile = {
  state: "CA",
  entityType: "llc",
  isFormed: true,
  inUnincorporatedArea: false,
} satisfies BusinessProfile;
const counties = [
  ["Orange", "Rule 222", "Regla 222", "aqmd.gov/home/permits"],
  ["Yolo", "notification card", "notificación del distrito", "ysaqmd.org/permits/stationary-sources"],
  ["Amador", "transfer form", "formulario de traspaso", "amadorcounty.gov/services/amador-air-district"],
  ["Kern", "including Bakersfield", "incluido Bakersfield", "arb.ca.gov/california-air-districts"],
  ["San Diego", "temporary operating permit", "permiso temporal", "sdapcd.org/content"],
  ["Ventura", "five miles", "cinco millas", "vcapcd.org/wp-content"],
  ["Mendocino", "moving permitted equipment", "trasladar equipos autorizados", "mcaqmd.org/permitting"],
  ["Imperial", "accepted identification", "identificación aceptada", "apcd.imperialcounty.org/wp-content"],
] as const;

it.each(counties)("shows the specific air permit path for %s", (county, detail, Spanish, source) => {
  const cities: Record<string, string> = {
    Orange: "Irvine",
    Yolo: "Davis",
    Amador: "Jackson",
    Kern: "Bakersfield",
    "San Diego": "San Diego",
    Ventura: "Ventura",
    Mendocino: "Ukiah",
    Imperial: "El Centro",
  };
  const p: BusinessProfile = { ...profile, county, city: cities[county], activities: ["stationary-source"] };
  const result = evaluate(p, { asOf });
  const item = result.items.find((i) => i.description?.includes(detail));
  expect(item?.description).toContain(detail);
  expect(item?.url).toContainEqual(expect.stringContaining(source));
  expect(localize(result, es).items.find((i) => i.id === item?.id)?.description).toContain(Spanish);
  expect(
    evaluate({ ...p, activities: [], naics: "541611" }, { asOf }).items.some((i) => i.title === item?.title),
  ).toBe(false);
  expect(buildCalendar(p, { from: asOf, to: "2027-12-31" }).events.some((i) => i.itemId === item?.id)).toBe(
    false,
  );
});

it("routes Alameda city tenant plans through its own Permit Center", () => {
  const p: BusinessProfile = {
    ...profile,
    city: "Alameda",
    county: "Alameda",
    inUnincorporatedArea: false,
    activities: ["tenant-improvement"],
  };
  const title = "Route Alameda fire plans through the Permit Center";
  const item = evaluate(p, { asOf }).items.find((i) => i.title === title);
  expect(item?.description).toContain("Fire Department handles inspections");
  expect(item?.url).toContainEqual(expect.stringContaining("alamedaca.gov"));
  for (const scoped of [
    { ...p, inUnincorporatedArea: true },
    { ...p, city: "Oakland" },
    { ...p, activities: [], naics: "541611" },
  ]) {
    expect(evaluate(scoped, { asOf }).items.some((i) => i.title === title)).toBe(false);
  }
});

it("separates Coalinga lodging registration from tax returns without inventing a date", () => {
  const p: BusinessProfile = { ...profile, city: "Coalinga", county: "Fresno", activities: ["hotel"] };
  const result = evaluate(p, { asOf });
  const item = result.items.find((i) => i.title === "Register to collect Coalinga lodging tax");
  expect(item?.description).toContain("within 15 days of starting hotel operations");
  expect(item?.cost).toMatchObject({ basis: "free" });
  expect(item?.url).toContainEqual(expect.stringContaining("library.municode.com"));
  expect(
    result.items.some((i) => i.title === "Check Coalinga’s quarterly lodging tax return and payment dates"),
  ).toBe(true);
  expect(
    evaluate({ ...p, activities: [], naics: "541611" }, { asOf }).items.some((i) => i.title === item?.title),
  ).toBe(false);
  expect(buildCalendar(p, { from: asOf, to: "2027-12-31" }).events.some((i) => i.itemId === item?.id)).toBe(
    false,
  );
});
