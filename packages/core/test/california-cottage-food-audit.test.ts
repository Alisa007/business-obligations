import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const cases = [
  [
    "Santa Rosa",
    "Sonoma",
    "Check the cottage food sales limit",
    "$177,756",
    "año de ventas",
    "www.cdph.ca.gov",
  ],
  [
    "Santa Rosa",
    "Sonoma",
    "Check cottage food staffing eligibility",
    "full-time-equivalent",
    "tiempo completo",
    "leginfo.legislature.ca.gov",
  ],
  [
    "Santa Rosa",
    "Sonoma",
    "Use potable water for cottage food preparation and cleaning",
    "indirect sewer connection",
    "pozo privado",
    "leginfo.legislature.ca.gov",
  ],
  [
    "Santa Rosa",
    "Sonoma",
    "Label cottage food products as state guidance requires",
    "12-point",
    "12 puntos",
    "www.cdph.ca.gov",
  ],
  [
    "Santa Rosa",
    "Sonoma",
    "Disclose cottage food registration in public advertising",
    "county of approval",
    "redes sociales",
    "leginfo.legislature.ca.gov",
  ],
  [
    "Pasadena",
    "Los Angeles",
    "Apply for cottage food approval from Pasadena Public Health",
    "Food Handler Card",
    "tarjeta de manipulador",
    "www.cityofpasadena.net",
  ],
  [
    "Los Angeles",
    "Los Angeles",
    "Check local cottage food registration or permit in Los Angeles County",
    "$292",
    "tarifas del año fiscal",
    "publichealth.lacounty.gov",
  ],
  [
    "Irvine",
    "Orange",
    "Check local cottage food registration or permit in Orange County",
    "renewal form",
    "inspección anual",
    "www.ochealthinfo.com",
  ],
  [
    "Daly City",
    "San Mateo",
    "Apply for San Mateo County cottage food approval through MyEHS",
    "up to 30 business days",
    "30 días hábiles",
    "smchealth.org",
  ],
  [
    "Sacramento",
    "Sacramento",
    "Use Sacramento County’s cottage food application and change process",
    "before resuming operations",
    "antes de reanudar",
    "emd.saccounty.gov",
  ],
] as const;
const asOf = "2026-12-21";
function profile(city: string, county: string): BusinessProfile {
  return {
    city,
    county,
    state: "CA",
    entityType: "llc",
    isFormed: true,
    homeBased: true,
    activities: ["cottage-food"],
    inUnincorporatedArea: false,
  };
}
it.each(cases)(
  "provides the verified cottage food step in %s",
  (city, county, title, en, spanish, domain) => {
    const p = profile(city, county);
    const result = evaluate(p, { asOf });
    const item = result.items.find((x) => x.title === title);
    expect(item?.description).toContain(en);
    expect(localize(result, es).items.find((x) => x.id === item?.id)?.description).toContain(spanish);
    expect([item?.url].flat().some((url) => url && new URL(url).hostname === domain)).toBe(true);
    expect(
      buildCalendar(p, { from: "2026-12-21", to: "2027-12-31" }).events.some((x) => x.title === title),
    ).toBe(false);
  },
);
it("does not apply Los Angeles County charges in an independent health jurisdiction", () => {
  for (const city of ["Pasadena", "Long Beach", "Vernon"]) {
    expect(
      evaluate(profile(city, "Los Angeles"), { asOf }).items.some((x) => x.description?.includes("$292")),
    ).toBe(false);
  }
});
it("does not apply cottage food duties to home meals", () => {
  const items = evaluate({ ...profile("Irvine", "Orange"), activities: ["mehko"] }, { asOf }).items;
  expect(items.some((x) => cases.some(([, , title]) => x.title === title))).toBe(false);
});
