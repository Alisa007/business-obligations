import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const cases = [
  ["Alameda", "Oakland", "outside Berkeley", "fuera de Berkeley", "health.alamedacountyca.gov"],
  ["Alameda", "Berkeley", "11.28.370", "11.28.370", "berkeleyca.gov"],
  ["Contra Costa", "Richmond", "$847 and $565", "$847 y $565", "cchealth.org"],
  ["Imperial", "El Centro", "$370 annual", "anual cuesta $370", "icphd.org"],
  ["Marin", "San Rafael", "expected March 1, 2027", "1 de marzo de 2027", "marincounty.gov"],
  ["San Francisco", "San Francisco", "Ordinance 282-26", "ordenanza 282-26", "sfgov.legistar.com"],
  ["San Mateo", "Daly City", "$1,535", "$1,535", "smchealth.org"],
  ["Santa Cruz", "Santa Cruz", "home evaluation", "evaluación del hogar", "scceh.com"],
  ["Solano", "Vallejo", "same-day meals", "comidas del mismo día", "solanocounty.gov"],
] as const;

function hasSourceHostname(urls: readonly string[] | undefined, domain: string): boolean {
  return (
    urls?.some((url) => {
      const hostname = new URL(url).hostname;
      return hostname === domain || hostname.endsWith(`.${domain}`);
    }) ?? false
  );
}

const title = "Check local licensing for a microenterprise home kitchen";
function business(county: string, city: string): BusinessProfile {
  return { state: "CA", county, city, entityType: "llc", homeBased: true, activities: ["home-kitchen"] };
}

it.each(cases)(
  "shows the correct home kitchen guidance in %s / %s",
  (county, city, english, spanish, host) => {
    const profile = business(county, city);
    const plan = evaluate(profile, { asOf: "2026-12-19" });
    const entry = plan.items.find((item) => item.title === title);
    const translated = localize(plan, es).items.find((item) => item.id === entry?.id);
    expect(entry?.description).toContain(english);
    expect(translated?.description).toContain(spanish);
    expect(hasSourceHostname(entry?.url, host)).toBe(true);
    expect(buildCalendar(profile, { from: "2026-12-19", to: "2027-12-31" }).events).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ title })]),
    );
  },
);

it("keeps county and city routing, cottage food, and pre-launch guidance distinct", () => {
  const city = business("Alameda", "Berkeley");
  const cottage = evaluate({ ...city, activities: ["cottage-food"], foodService: true });
  expect(cottage.items.some((item) => item.title === title)).toBe(false);
  const unincorporated = evaluate({ ...city, inUnincorporatedArea: true });
  const route = unincorporated.items.find((item) => item.title === title);
  expect(route?.description).toContain("outside Berkeley");
  const sacramento = evaluate(business("Sacramento", "Sacramento")).items.find(
    (item) => item.title === title,
  );
  expect(sacramento?.description).toContain("Applications are not open");
  const la = evaluate(business("Los Angeles", "Pasadena")).items.find((item) => item.title === title);
  expect(la).toBeDefined();
  expect(hasSourceHostname(la?.url, "lacounty.gov")).toBe(false);
});
