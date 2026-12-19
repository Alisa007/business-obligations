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
    "ca-waste-tire-hauler-expiration",
    "used-waste-tire-hauling",
    "expires December 31",
    "https://calrecycle.ca.gov/tires/haulers/",
    "Verifique cuándo renovar el registro de transporte de neumáticos usados en California",
  ],
  [
    "ca-waste-tire-manifest-deadline",
    "used-waste-tire-hauling",
    "within 90 days",
    "https://calrecycle.ca.gov/Tires/Manifest/forms/",
    "Presente a tiempo la bitácora de neumáticos usados de California",
  ],
  [
    "ca-waste-tire-facility-permit",
    "ca-waste-tire-stockpile",
    "major starts at 5,000",
    "https://calrecycle.ca.gov/tires/facilities/permit/",
    "Verifique el permiso de California para almacenar neumáticos usados",
  ],
  [
    "ca-waste-tire-unregistered-receiver",
    "ca-waste-tire-unregistered-receipt",
    "Form 204 within 30 days",
    "https://calrecycle.ca.gov/Tires/Manifest/forms/",
    "Informe la recepción de neumáticos de un transportista no inscrito en California",
  ],
  [
    "ca-used-oil-collection-center",
    "ca-public-used-oil-collection-center",
    "40 cents per gallon",
    "https://calrecycle.ca.gov/usedoil/certcenters/",
    "Certifique un centro público de aceite usado en California",
  ],
  [
    "ca-used-oil-generator-incentive",
    "ca-own-equipment-used-oil-incentive",
    "Form 30",
    "https://calrecycle.ca.gov/usedoil/generators/",
    "Inscríbase para el incentivo de aceite industrial usado de California",
  ],
  [
    "ca-cgp-nonvisible-report",
    "ca-cgp-nonvisible-monitoring",
    "30 days of obtaining analytical results",
    "https://www.waterboards.ca.gov/board_decisions/adopted_orders/water_quality/2022/wqo_2022-0057-dwq.pdf#page=332",
    "Informe contaminantes no visibles bajo el permiso de construcción de California",
  ],
  [
    "ca-cgp-receiving-water-report",
    "ca-cgp-receiving-water-monitoring",
    "10 days of the precipitation event",
    "https://www.waterboards.ca.gov/board_decisions/adopted_orders/water_quality/2022/wqo_2022-0057-dwq.pdf#page=332",
    "Informe el muestreo de aguas receptoras de obras en California",
  ],
  [
    "ca-cgp-dewatering-notice",
    "ca-cgp-attachment-j-dewatering",
    "24 hours before planned",
    "https://www.waterboards.ca.gov/water_issues/programs/stormwater/construction/docs/2022-cgp-dewatering-guidance.pdf#page=3",
    "Notifique el bombeo de agua de obras sujeto al permiso de California",
  ],
  [
    "ca-igp-storm-sample-collection",
    "ca-industrial-stormwater-sampling-results",
    "two qualifying events per reporting half",
    "https://waterboards.ca.gov/water_issues/programs/stormwater/docs/2026/2026-igp-el-nino-guidance-letter.pdf#page=2",
    "Tome a tiempo muestras de aguas pluviales industriales en California",
  ],
] as const)("shows %s only for its California activity", (key, activity, note, url, translated) => {
  const profile: BusinessProfile = { ...base, activities: [activity] };
  const result = evaluate(profile, { asOf });
  const item = result.items.find((x) => x.id.endsWith(key));
  expect(item?.description).toContain(note);
  expect([item?.url].flat()).toContain(url);
  expect(localize(result, es).items.find((x) => x.id === item?.id)?.title).toBe(translated);
  for (const inactive of [
    { ...profile, activities: [] },
    { ...profile, state: "OR", city: "Portland", county: "Multnomah" },
  ]) {
    expect(evaluate(inactive, { asOf }).items.some((x) => x.id === item?.id)).toBe(false);
  }
  expect(
    buildCalendar(profile, { from: asOf, to: "2027-12-31" }).events.some((x) => x.itemId === item?.id),
  ).toBe(false);
});
