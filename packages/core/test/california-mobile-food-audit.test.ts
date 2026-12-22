import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-21";

function profile(city: string, county: string, activities: string[]): BusinessProfile {
  return { city, county, activities, state: "CA", entityType: "llc", isFormed: true };
}

const cases = [
  [
    "Los Angeles",
    "Los Angeles",
    "cmfo",
    "Check Los Angeles County food truck or sidewalk cart health approval",
    "up to two carts",
    "hasta dos carritos",
    "publichealth.lacounty.gov",
  ],
  [
    "Concord",
    "Contra Costa",
    "food-truck",
    "Check Contra Costa County mobile food permit, commissary and site rules",
    "does not need a separate temporary event food permit",
    "no necesita otro permiso",
    "www.cchealth.org",
  ],
  [
    "Irvine",
    "Orange",
    "cmfo",
    "Check Orange County’s food truck permit and field inspection for renewal",
    "does not submit fresh plans",
    "no tiene que presentar planos nuevos",
    "www.ochealthinfo.com",
  ],
  [
    "Sacramento",
    "Sacramento",
    "cmfo",
    "Check Sacramento County’s category D mobile food plans and inspection",
    "site evaluation and home storage endorsement",
    "evaluación del sitio",
    "emd.saccounty.gov",
  ],
  [
    "San Luis Obispo",
    "San Luis Obispo",
    "food-truck",
    "Check San Luis Obispo County’s mobile permit and commissary agreement",
    "after the unit passes its inspection",
    "cuando la unidad pasa la inspección",
    "www.slocounty.ca.gov",
  ],
  [
    "Vernon",
    "Los Angeles",
    "food-truck",
    "Check Vernon’s city health permit for mobile food",
    "Vernon Fire Department approval",
    "Bomberos de Vernon",
    "www.cityofvernonca.gov",
  ],
  [
    "Long Beach",
    "Los Angeles",
    "food-truck",
    "Obtain Long Beach health approval for a motorized food truck",
    "submit plans to Long Beach’s health department",
    "presente los planos",
    "www.longbeach.gov",
  ],
  [
    "Riverside",
    "Riverside",
    "sidewalk-food-vending",
    "Use Riverside’s city permit for sidewalk food carts",
    "pedestrian food vendor application",
    "solicitud de vendedor ambulante",
    "www.riversideca.gov",
  ],
  [
    "Santa Rosa",
    "Sonoma",
    "cmfo",
    "Check California’s health permit exemption for small compact food displays",
    "25 square feet or less",
    "25 pies cuadrados o menos",
    "leginfo.legislature.ca.gov",
  ],
  [
    "Santa Rosa",
    "Sonoma",
    "food-truck",
    "Verify restroom access for California food truck stops over one hour",
    "within 200 feet along the walking route",
    "200 pies por la ruta a pie",
    "leginfo.legislature.ca.gov",
  ],
] as const;

it.each(cases)(
  "shows the verified mobile food detail in %s (%s, %s)",
  (city, county, activity, title, en, spanish, host) => {
    const p = profile(
      city,
      county,
      activity === "sidewalk-food-vending" ? ["sidewalk-vending", "food-cart"] : [activity],
    );
    const plan = evaluate(p, { asOf });
    const item = plan.items.find((candidate) => candidate.title === title);
    expect(item?.description).toContain(en);
    expect(localize(plan, es).items.find((candidate) => candidate.id === item?.id)?.description).toContain(
      spanish,
    );
    expect([item?.url].flat().some((url) => url && new URL(url).hostname === host)).toBe(true);
    expect(
      buildCalendar(p, { from: asOf, to: "2027-12-31" }).events.some((event) => event.title === title),
    ).toBe(false);
  },
);

it("keeps Los Angeles County health storage guidance out of the three independent health cities", () => {
  for (const city of ["Vernon", "Pasadena", "Long Beach"]) {
    const plan = evaluate(profile(city, "Los Angeles", ["cmfo"]), { asOf });
    expect(plan.items.some((item) => item.title === cases[0][3])).toBe(false);
  }
});

it("does not confuse a compact cart with a motorized food truck when NAICS is shared", () => {
  const p = { ...profile("Long Beach", "Los Angeles", ["cmfo"]), naics: "722330" };
  const titles = evaluate(p, { asOf }).items.map((item) => item.title);
  expect(titles).toContain(cases[8][3]);
  expect(titles).not.toContain(cases[6][3]);
  expect(titles).not.toContain(cases[9][3]);
});

it("does not show Riverside city sidewalk food guidance for merchandise, motorized trucks, or another city", () => {
  for (const p of [
    profile("Riverside", "Riverside", ["sidewalk-vending"]),
    profile("Riverside", "Riverside", ["food-truck"]),
    profile("Corona", "Riverside", ["sidewalk-vending", "food-cart"]),
  ]) {
    expect(evaluate(p, { asOf }).items.some((item) => item.title === cases[7][3])).toBe(false);
  }
});
