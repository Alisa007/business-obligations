import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2027-01-05";
const profile = (
  city: string,
  county: string,
  activities: BusinessProfile["activities"] = [],
  inUnincorporatedArea = false,
): BusinessProfile => ({
  state: "CA",
  city,
  county,
  entityType: "llc",
  isFormed: true,
  activities,
  inUnincorporatedArea,
});
const check = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.title.includes(title));

it.each([
  ["Perris", "Riverside", "8.750%"],
  ["Red Bluff", "Tehama", "8.500%"],
  ["Calabasas", "Los Angeles", "11.250%"],
  ["Commerce", "Los Angeles", "11.250%"],
] as const)("uses the city-only %s rate and October effective date", (city, county, rate) => {
  const p = profile(city, county, ["taxable-district-sales"]);
  const title = "October 2026 district sales tax";
  const item = check(p, title);
  expect(item?.description).toContain(rate);
  expect(item?.description).toContain("October 1, 2026");
  expect(item?.url).toContain("https://cdtfa.ca.gov/formspubs/L1037.pdf");
  expect(check(profile(city, county), title)).toBeUndefined();
  expect(check({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
  const events = buildCalendar(p, { from: asOf, to: "2027-12-31" }).events;
  expect(events.some((e) => e.itemId === item?.id)).toBe(false);
  expect(toICS(events, { calendarName: "Audit" })).not.toContain("October 2026 district sales tax");
  expect(localize(evaluate(p, { asOf }), es).items.find((i) => i.id === item?.id)?.description).toContain(
    "octubre de 2026",
  );
});

it.each([
  [
    profile("Ashland", "Alameda", ["utility-supplier-tax-remittance"], true),
    "File Alameda County utility",
    "6.5%",
    "last day",
    "condado de Alameda",
  ],
  [
    profile("Oakland", "Alameda", ["paid-parking-lot-operation"]),
    "remit Oakland’s parking tax",
    "20%",
    "20th",
    "Oakland",
  ],
] as const)("limits operator remittance to %j", (p, title, rate, when, translated) => {
  const i = check(p, title);
  expect(i?.description).toContain(rate);
  expect(i?.description).toContain(when);
  expect(i?.url?.length).toBeGreaterThan(0);
  expect(check({ ...p, activities: [] }, title)).toBeUndefined();
  expect(check({ ...p, inUnincorporatedArea: !p.inUnincorporatedArea }, title)).toBeUndefined();
  expect(localize(evaluate(p, { asOf }), es).items.find((j) => j.id === i?.id)?.title).toContain(translated);
  expect(buildCalendar(p, { from: asOf, to: "2027-12-31" }).events.some((e) => e.itemId === i?.id)).toBe(
    false,
  );
});
it.each([
  [profile("Chino", "San Bernardino"), "renew a Chino business license", "$75,000", "Medida F"],
  [
    profile("Upland", "San Bernardino"),
    "Upland business license tax certificate",
    "transition rates in 2027",
    "Medida M",
  ],
  [profile("Placentia", "Orange", ["lodging"]), "Placentia’s hotel", "January 1, 2027", "Medida L"],
  [
    profile("Hawthorne", "Los Angeles", ["hotel"]),
    "Hawthorne’s quarterly city lodging",
    "12% to 17%",
    "Medida O",
  ],
] as const)(
  "preserves the existing filing and adds the adopted rule for %j",
  (p, title, detail, translation) => {
    const i = check(p, title);
    expect(i?.description).toContain(detail);
    expect(i?.url?.length).toBeGreaterThan(1);
    expect(localize(evaluate(p, { asOf }), es).items.find((j) => j.id === i?.id)?.description).toContain(
      translation,
    );
  },
);
