import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2027-01-05";
const base = {
  state: "CA",
  city: "Fresno",
  county: "Fresno",
  entityType: "llc",
  isFormed: true,
} satisfies BusinessProfile;

it.each([
  [
    "out-of-state-accounting-firm-attest",
    "out-of-state accounting firm",
    "does not replace firm registration",
    "firma contable",
  ],
  [
    "dpr-pest-control-business-for-hire",
    "register a California pest control business",
    "each county",
    "empresa",
  ],
  ["dpr-maintenance-gardener-pest-control", "maintenance gardener", "$360", "jardineros"],
  ["dpr-pest-control-dealer-end-user", "California pest control dealer", "designated agent", "distribuidor"],
  [
    "dpr-pesticide-broker-first-distribution",
    "California pesticide broker",
    "no-fee broker application",
    "intermediario",
  ],
  [
    "dpr-pesticide-mill-assessment",
    "pesticide sales and mill assessment",
    "30 mills from July 1, 2027",
    "gravamen",
  ],
  [
    "dpr-agricultural-pest-control-adviser",
    "agricultural pest control adviser",
    "County registration is annual",
    "asesor",
  ],
  [
    "dpr-qualified-applicator-credential",
    "qualified applicator license and certificate",
    "distinct credential",
    "aplicador",
  ],
  [
    "dpr-private-applicator-certification",
    "county private applicator certificate",
    "up to three years",
    "privado",
  ],
  ["dpr-pesticide-product-registration", "California pesticide product", "$2,300", "producto"],
] as const)("matches the applicable license or filing for %s", (activity, title, detail, translated) => {
  const p: BusinessProfile = { ...base, activities: [activity] };
  const r = evaluate(p, { asOf });
  const i = r.items.find((x) => x.title.includes(title));
  expect(i?.description).toContain(detail);
  expect(i?.url?.length).toBeGreaterThan(0);
  expect(localize(r, es).items.find((x) => x.id === i?.id)?.title).toContain(translated);
  for (const q of [
    { ...p, activities: [] },
    { ...p, state: "OR", city: "Portland", county: "Multnomah" },
  ]) {
    expect(evaluate(q, { asOf }).items.some((x) => x.id === i?.id)).toBe(false);
  }
  expect(buildCalendar(p, { from: asOf, to: "2027-12-31" }).events.some((x) => x.itemId === i?.id)).toBe(
    false,
  );
});
