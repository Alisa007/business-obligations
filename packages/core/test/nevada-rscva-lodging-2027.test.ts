import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import { withZip } from "../src/zip-entry";
const base: BusinessProfile = {
  state: "NV",
  county: "Washoe",
  city: "Reno",
  entityType: "llc",
  isFormed: true,
  inUnincorporatedArea: false,
  activities: ["hotel"],
};
const titles = [
  "Check the RSCVA room-tax license before operating",
  "Check the RSCVA room-tax license when the operator or owner changes",
  "Confirm the property’s RSCVA lodging-tax district and rate",
  "Calculate RSCVA taxable room receipts and documented exclusions",
  "Disclose RSCVA room tax and show it separately on guest records",
  "Confirm the RSCVA lodging-tax reporting period and payment date",
  "File signed RSCVA lodging returns even when no tax is owed",
  "Check RSCVA lodging-tax late and erroneous return penalties",
  "Document the RSCVA 28-day lodging-tax exemption and narrow 10-day alternative",
  "Maintain RSCVA daily lodging-tax records and audit evidence",
] as const;
const cases = [
  [0, "2026, 2030", "2026, 2030", "room-tax-license-application"],
  [1, "nontransferable", "no es transferible", "2019-Regulations"],
  [2, "13.5% in Reno districts D and E", "13.5% en los distritos D y E de Reno", "2018TaxReturn135"],
  [
    3,
    "Individual guest cancellation fees are taxable",
    "Los cargos por cancelar de huéspedes individuales son gravables",
    "2019-Regulations",
  ],
  [4, "operator is liable even if", "operador responde incluso si", "2019-Regulations"],
  [5, "delinquent only after the 15th", "en mora solo después del día 15", "2019-Regulations"],
  [6, "even if no tax is owed", "incluso cuando no adeude impuesto", "2018TaxReturn13"],
  [7, "$100 or 10%", "$100 y 10%", "2019-Regulations"],
  [8, "one-third of annual gross income", "un tercio de ingresos brutos anuales", "2019-Regulations"],
  [9, "at least eight years", "al menos ocho años", "2019-Regulations"],
] as const;
const get = (p: BusinessProfile) => evaluate(p, { asOf: "2027-01-02" });
const targets = (p: BusinessProfile) =>
  get(p).items.filter((i) => titles.includes(i.title as (typeof titles)[number]));
it.each(cases)("verifies RSCVA root %i in both locales", (k, en, sp, source) => {
  const result = get(base);
  const item = result.items.find((i) => i.title === titles[k]);
  const tr = localize(result, es).items.find((i) => i.id === item?.id);
  expect(item).toBeDefined();
  expect(item?.kind).toBe("prompt");
  expect([item?.description, item?.cost.note, item?.penalty?.note].join(" ")).toContain(en);
  expect([tr?.description, tr?.cost.note, tr?.penalty?.note].join(" ")).toContain(sp);
  expect(item?.url?.some((u) => u.includes(source))).toBe(true);
  expect(item?.provenance?.checkedOn).toBe("2027-01-02");
});
it("covers incorporated and unincorporated property, not unrelated counties or mere service contractors", () => {
  for (const p of [
    base,
    { ...base, city: "Sparks" },
    { ...base, city: "Incline Village", inUnincorporatedArea: true },
    { ...base, city: "Sparks", inUnincorporatedArea: true },
    { ...base, activities: ["airbnb"] },
    { ...base, activities: ["short-term-rental"] },
    { ...base, activities: [], naics: "721110" },
    withZip({ zip: "89431", entityType: "llc", isFormed: true, activities: ["lodging"] }),
  ] as BusinessProfile[]) {
    expect(targets(p)).toHaveLength(10);
  }
  for (const p of [
    { ...base, county: "Clark", city: "Las Vegas" },
    { ...base, county: "Carson City (city)", city: "Carson City" },
    { ...base, activities: ["hotel-housekeeping-contractor"] },
    { ...base, activities: ["long-term-residential-rental"] },
    { ...base, activities: [], naics: "561720" },
    { ...base, activities: [] },
    { ...base, state: "CA", county: "San Diego", city: "San Diego" },
  ] as BusinessProfile[]) {
    expect(targets(p)).toHaveLength(0);
  }
});
it("distinguishes platform, resident-owner and ordinary STR permit scope without false dates", () => {
  const owner = { ...base, activities: ["airbnb"] } as BusinessProfile;
  const license = targets(owner).find((i) => i.title === titles[0]);
  expect(license?.description).toContain("exclusively through Airbnb");
  expect(license?.description).toContain("principal owner also resides");
  expect(license?.description).toContain("Tahoe Basin only");
  expect(license?.description).toContain("not an ordinary county business license");
  const calendar = buildCalendar(owner, { from: "2027-01-01", to: "2027-12-31" }).events;
  expect(calendar.some((e) => titles.includes(e.title as (typeof titles)[number]))).toBe(false);
  expect(toICS(calendar)).not.toContain("RSCVA");
  const filing = targets(owner).find((i) => i.title === titles[5]);
  expect(filing?.description).toContain("Homeowner Rental properties report quarterly");
  expect(filing?.description).toContain("next regular business day");
  expect(filing?.due).toBeUndefined();
  expect(targets(base).find((i) => i.title === titles[7])?.penalty?.note).toContain("1.5%");
});
