import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const date = "2026-12-21";
function profile(city: string, county: string, activity?: string): BusinessProfile {
  return {
    state: "CA",
    county,
    city,
    entityType: "llc",
    isFormed: true,
    activities: activity ? [activity] : [],
  };
}

const cases = [
  [
    "Santa Rosa",
    "Sonoma",
    "commercial-scale",
    "Use an approved model for California commercial weighing or measuring",
    "exact model",
    "modelo exacto",
    "www.cdfa.ca.gov",
  ],
  [
    "Santa Rosa",
    "Sonoma",
    "commercial-measurement-service",
    "Register a commercial measurement service agency and license its agents",
    "individual service agent license",
    "licencia de cada técnico",
    "www.cdfa.ca.gov",
  ],
  [
    "Santa Rosa",
    "Sonoma",
    "commercial-measurement-service",
    "Notify the county sealer after covered commercial device work",
    "24 hours following repair",
    "24 horas después",
    "www.cdfa.ca.gov",
  ],
  [
    "Santa Rosa",
    "Sonoma",
    "certified-weighmaster",
    "Maintain California weighmaster licensing for certified bulk measurements",
    "active deputies and locations",
    "suplentes activos",
    "www.cdfa.ca.gov",
  ],
  [
    "Santa Rosa",
    "Sonoma",
    "certified-weighmaster",
    "Keep California weighmaster certificates and correction records",
    "for four years",
    "durante cuatro años",
    "www.cdfa.ca.gov",
  ],
  [
    "Los Angeles",
    "Los Angeles",
    "automated-retail-pos",
    "Register automated retail checkout stations in Los Angeles County",
    "enter the price manually is exempt",
    "ingresa el precio manualmente",
    "acwm.lacounty.gov",
  ],
  [
    "Oakland",
    "Alameda",
    "automated-retail-pos",
    "Obtain and post an Alameda County scanner certificate for each location",
    "cannot be transferred",
    "no se transfieren",
    "www.acgov.org",
  ],
  [
    "San Diego",
    "San Diego",
    "commercial-scale",
    "Register and get San Diego County approval before using a commercial scale or meter",
    "before placing a commercial scale or meter in service",
    "antes de poner en servicio",
    "www.sandiegocounty.gov",
  ],
  [
    "Irvine",
    "Orange",
    "commercial-ev-charging",
    "Use Orange County’s commercial charging equipment location form",
    "WM 1001.EVSE",
    "puertos de recarga",
    "awm.oc.gov",
  ],
  [
    "Redwood City",
    "San Mateo",
    "commercial-submeter",
    "Arrange San Mateo County testing for commercial submeters",
    "Submeter Testing Submission Form",
    "formulario específico",
    "www.smcgov.org",
  ],
] as const;

it.each(cases)(
  "shows the verified measurement rule in %s (%s, %s)",
  (city, county, activity, title, english, spanish, host) => {
    const p = profile(city, county, activity);
    const plan = evaluate(p, { asOf: date });
    const item = plan.items.find((candidate) => candidate.title === title);
    expect(item?.description).toContain(english);
    expect(localize(plan, es).items.find((candidate) => candidate.id === item?.id)?.description).toContain(
      spanish,
    );
    expect([item?.url].flat().some((url) => url && new URL(url).hostname === host)).toBe(true);
    expect(
      buildCalendar(p, { from: date, to: "2027-12-31" }).events.some((event) => event.title === title),
    ).toBe(false);
  },
);

it("does not confuse the device operator with a repair agency or weighmaster", () => {
  const plan = evaluate(profile("San Diego", "San Diego", "commercial-scale"), { asOf: date });
  expect(plan.items.some((item) => cases.slice(1, 5).some((row) => row[3] === item.title))).toBe(false);
});

it("does not infer computerized pricing merely from a retail NAICS code", () => {
  for (const [city, county] of [
    ["Los Angeles", "Los Angeles"],
    ["Oakland", "Alameda"],
  ] as const) {
    const plan = evaluate({ ...profile(city, county), naics: "445110" }, { asOf: date });
    expect(plan.items.some((item) => item.title === cases[5][3] || item.title === cases[6][3])).toBe(false);
  }
});

it("does not use another county’s scanner form or private charging form", () => {
  for (const p of [
    profile("Irvine", "Orange", "automated-retail-pos"),
    profile("Irvine", "Orange"),
    profile("Redwood City", "San Mateo", "commercial-ev-charging"),
  ]) {
    const plan = evaluate(p, { asOf: date });
    expect(
      plan.items.some((item) =>
        [cases[5][3], cases[6][3], cases[8][3], cases[9][3]].some((title) => title === item.title),
      ),
    ).toBe(false);
  }
});

it("does not apply the California weights-and-measures rules to an Oregon primary operation", () => {
  const p: BusinessProfile = {
    state: "OR",
    city: "Salem",
    county: "Marion",
    entityType: "llc",
    isFormed: true,
    activities: ["certified-weighmaster"],
  };
  const plan = evaluate(p, { asOf: date });
  expect(plan.items.some((item) => item.title === cases[3][3] || item.title === cases[4][3])).toBe(false);
});
