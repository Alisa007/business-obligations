import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2027-01-05";
const profile = (
  city: string,
  county: string,
  activities: BusinessProfile["activities"],
): BusinessProfile => ({
  state: "CA",
  city,
  county,
  entityType: "llc",
  isFormed: true,
  activities,
  inUnincorporatedArea: false,
});

it.each([
  ["Bell Gardens", "Los Angeles", "0.75% to 1%", "11.250%", "October", "octubre"],
  ["Covina", "Los Angeles", "0.25% city tax", "11.250%", "October", "octubre"],
  ["El Segundo", "Los Angeles", "0.50% city tax", "10.750%", "October", "octubre"],
  ["Gardena", "Los Angeles", "0.25% city tax", "11.250%", "October", "octubre"],
  ["San Marino", "Los Angeles", "1% city tax", "11.250%", "October", "octubre"],
  ["Dunsmuir", "Siskiyou", "0.50% city tax", "8.250%", "April", "abril"],
  ["McFarland", "Kern", "1% city tax", "9.250%", "April", "abril"],
  ["Colma", "San Mateo", "0.50% municipal tax", "9.875%", "April", "abril"],
  ["Santa Fe Springs", "Los Angeles", "11.000% combined", "11.500%", "April", "abril"],
] as const)(
  "uses the verified transaction rate and city scope for %s",
  (city, county, local, rate, month, mes) => {
    const p = profile(city, county, ["taxable-district-sales"]);
    const title = city + "’s 2026 district sales tax change";
    const r = evaluate(p, { asOf });
    const i = r.items.find((x) => x.title.includes(title));
    expect(i?.description).toContain(local);
    expect(i?.description).toContain(rate);
    expect(i?.description).toContain(month + " 1, 2026");
    expect(i?.description).toContain("state return");
    expect(i?.url).toContain(
      "https://cdtfa.ca.gov/formspubs/" + (month === "October" ? "L1037" : "L1022") + ".pdf",
    );
    expect(localize(r, es).items.find((x) => x.id === i?.id)?.description).toContain(
      "de " + mes + " de 2026",
    );
    for (const other of [
      { ...p, activities: [] },
      { ...p, inUnincorporatedArea: true },
    ]) {
      expect(evaluate(other, { asOf }).items.some((x) => x.id === i?.id)).toBe(false);
    }
    const events = buildCalendar(p, { from: asOf, to: "2027-12-31" }).events;
    expect(events.some((x) => x.itemId === i?.id)).toBe(false);
    expect(toICS(events, { calendarName: "Audit" })).not.toContain("2026 district sales tax change");
  },
);

it("retains the Needles monthly return and successive lodging tax rates", () => {
  const p = profile("Needles", "San Bernardino", ["rv-park"]);
  const r = evaluate(p, { asOf });
  const lodging = r.items.find((x) => x.title.includes("Needles’ monthly city lodging"));
  expect(lodging?.description).toContain("30 days");
  expect(lodging?.description).toContain(
    "12% on January 1, 2027, to 13% on January 1, 2029 and to 14% on January 1, 2030",
  );
  expect(lodging?.url).toContain("https://results.rov.sbcounty.gov/Results/20261103");
  expect(localize(r, es).items.find((x) => x.id === lodging?.id)?.description).toContain(
    "13% el 1 de enero de 2029",
  );
  expect(evaluate({ ...p, activities: [] }, { asOf }).items.some((x) => x.id === lodging?.id)).toBe(false);
});
