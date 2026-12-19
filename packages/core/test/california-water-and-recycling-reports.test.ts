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
    "ca-cgp-field-sampling",
    "ca-cgp-field-sampling",
    "within 10 days",
    "https://www.waterboards.ca.gov/board_decisions/adopted_orders/water_quality/2022/wqo_2022-0057-dwq.pdf#page=332",
    "Presente los resultados de campo de aguas pluviales de construcción en California",
  ],
  [
    "ca-ust-installation-certification",
    "ca-ust-installation-certification",
    "within 30 days",
    "https://waterboards.ca.gov/ust/cers/bu05_ust_repairs.html",
    "Certifique la instalación o modificación de tanques subterráneos en California",
  ],
  [
    "ca-ust-financial-responsibility",
    "ca-ust-financial-responsibility",
    "third-party damages",
    "https://www.waterboards.ca.gov/water_issues/programs/ustcf/financialresponsibility.html",
    "Documente la responsabilidad financiera de tanques de petróleo en California",
  ],
  [
    "ca-winery-land-discharge-enrollment",
    "ca-winery-land-discharge-enrollment",
    "10,000 to 15 million",
    "https://www.waterboards.ca.gov/water_issues/programs/waste_discharge_requirements/winery_order.html",
    "Verifique el permiso de aguas residuales de bodegas en California",
  ],
  [
    "ca-winery-land-discharge-annual-report",
    "ca-winery-land-discharge-annual-report",
    "April 1",
    "https://www.waterboards.ca.gov/board_decisions/adopted_orders/water_quality/2022/wqo2021-0002-dwq.pdf#page=112",
    "Presente el informe anual de la orden de bodegas de California",
  ],
  [
    "ca-crv-plastic-beverage-manufacturer-report",
    "ca-crv-plastic-beverage-manufacturer-report",
    "March 1",
    "https://calrecycle.ca.gov/bevcontainer/bevdistman/plasticrpt/",
    "Declare el contenido plástico de envases de bebidas CRV en California",
  ],
  [
    "ca-crv-plastic-material-reclaimer-report",
    "ca-crv-plastic-material-reclaimer-report",
    "March 1",
    "https://calrecycle.ca.gov/bevcontainer/bevdistman/plasticmaterialreclaimer/",
    "Presente el informe de recuperación de plástico CRV en California",
  ],
  [
    "ca-crv-postconsumer-resin-manufacturer-report",
    "ca-crv-postconsumer-resin-manufacturer-report",
    "bottle-grade",
    "https://calrecycle.ca.gov/bevcontainer/bevdistman/manufacturerofpcr/",
    "Presente el informe de fabricación de plástico posconsumo de California",
  ],
  [
    "ca-cbep-manufacturer-retailer-notice",
    "ca-cbep-manufacturer",
    "brand and model",
    "https://calrecycle.ca.gov/Electronics/Manufacturer/",
    "Envíe el aviso anual de productos con batería a comercios de California",
  ],
  [
    "ca-cbep-annual-manufacturer-report",
    "ca-cbep-manufacturer",
    "starting in 2027",
    "https://calrecycle.ca.gov/Electronics/Manufacturer/",
    "Presente el informe del fabricante de productos con batería de California",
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
