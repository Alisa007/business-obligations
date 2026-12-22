import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const asOf = "2026-12-21";
const base: BusinessProfile = {
  state: "CA",
  county: "San Diego",
  city: "Alpine",
  inUnincorporatedArea: true,
  isFormed: true,
  entityType: "llc",
};
const cases = [
  [
    "certified-farmers-market-operator",
    "Get the county certificate to operate a California certified farmers’ market",
    "market is located",
    "donde se realiza el mercado",
    "state",
  ],
  [
    "certified-farmers-market-producer",
    "Get a California certified producer’s certificate before selling",
    "production land",
    "terreno o instalación",
    "state",
  ],
  [
    "certified-farmers-market-producer",
    "Report intended crops for California producer certification",
    "crop details annually",
    "cada año",
    "state",
  ],
  [
    "certified-farmers-market-operator",
    "File the quarterly California farmers’ market vendor report",
    "nonoperating quarter",
    "no operó",
    "state",
  ],
  [
    "certified-farmers-market-operator",
    "Keep itemized California farmers’ market sales lists",
    "18 months",
    "18 meses",
    "state",
  ],
  [
    "certified-farmers-market-producer",
    "Post producer identification at a California certified farmers’ market",
    "county of production",
    "condado de producción",
    "state",
  ],
  [
    "certified-farmers-market-producer",
    "Check the rules before selling for another certified California producer",
    "up to two",
    "hasta a dos",
    "state",
  ],
  [
    "certified-mobile-farmers-market",
    "Register a California certified mobile farmers’ market with CDFA",
    "sales-stop schedule",
    "itinerario de venta",
    "state",
  ],
  [
    "certified-mobile-farmers-market",
    "Get mobile food approval for a California certified mobile farmers’ market",
    "each county",
    "cada condado",
    "state",
  ],
  [
    "certified-farmers-market-operator",
    "Get site approval for an unincorporated San Diego farmers’ market",
    "hours and parking",
    "horarios y estacionamiento",
    "county",
  ],
] as const;

it.each(cases)("%s: %s", (activity, title, english, spanish, jurisdiction) => {
  const profile = { ...base, activities: [activity] };
  const plan = evaluate(profile, { asOf });
  const item = plan.items.find((x) => x.title === title);
  expect(item?.jurisdiction).toBe(jurisdiction);
  expect(item?.description).toContain(english);
  expect(item?.url?.[0]).toMatch(/^https:\/\//);
  expect(localize(plan, es).items.find((x) => x.id === item?.id)?.description).toContain(spanish);
  expect(
    evaluate({ ...base, activities: ["mobile-food"] }, { asOf }).items.some((x) => x.title === title),
  ).toBe(false);
  expect(buildCalendar(profile, { from: asOf, to: "2027-12-31" }).events.some((x) => x.title === title)).toBe(
    false,
  );
});

it("does not route an incorporated market to county site approval", () => {
  const plan = evaluate(
    {
      ...base,
      city: "San Diego",
      inUnincorporatedArea: false,
      activities: ["certified-farmers-market-operator"],
    },
    { asOf },
  );
  expect(plan.items.some((x) => x.title === cases[9][1])).toBe(false);
  expect(plan.items.some((x) => x.title === cases[0][1])).toBe(true);
});

it("does not treat a mobile market as a fixed market or a grower", () => {
  const plan = evaluate({ ...base, activities: ["certified-mobile-farmers-market"] }, { asOf });
  expect(plan.items.some((x) => x.title === cases[7][1])).toBe(true);
  for (const index of [0, 1, 2, 3, 9]) {
    expect(plan.items.some((x) => x.title === cases[index]![1])).toBe(false);
  }
});
