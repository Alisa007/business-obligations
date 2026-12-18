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
    "mattress-retailer-stewardship",
    "new-mattress-retail",
    "$18",
    "https://mattressrecyclingcouncil.org/2026-california-mattress-recycling-fee-adjustment/",
    null,
  ],
  [
    "mattress-retailer-registration",
    "new-mattress-retail",
    "Mattress Recycling Council",
    "https://calrecycle.ca.gov/epr/enforcement/mattress-epr-enforcement/",
    "Registre las ventas minoristas de colchones para reciclaje en California",
  ],
  [
    "ca-mattress-producer-plan",
    "ca-mattress-producer",
    "own plan",
    "https://calrecycle.ca.gov/epr/enforcement/mattress-epr-enforcement/",
    "Participe en un plan aprobado de reciclaje de colchones en California",
  ],
  [
    "ca-mattress-material-report",
    "ca-mattress-waste-reporting-facility",
    "May 1",
    "https://calrecycle.ca.gov/mattresses/annualreport/faq/",
    "Presente el informe de recuperación de colchones en California",
  ],
  [
    "ca-carpet-manufacturer-plan",
    "ca-carpet-manufacturer",
    "approved Carpet Stewardship Plan",
    "https://calrecycle.ca.gov/epr/enforcement/carpet-epr-enforcement/",
    "Participe en un plan de gestión de alfombras como fabricante en California",
  ],
  [
    "ca-carpet-compliant-suppliers",
    "covered-carpet-retail",
    "including for online sales",
    "https://calrecycle.ca.gov/Carpet/MfrBrands/",
    "Verifique los proveedores de alfombras autorizados en California",
  ],
  [
    "ca-paint-manufacturer-stewardship",
    "ca-architectural-paint-manufacturer",
    "CalRecycle-approved program",
    "https://calrecycle.ca.gov/epr/enforcement/paint/",
    "Participe en el programa de gestión de pinturas arquitectónicas de California",
  ],
  [
    "ca-crv-third-party-plastic-proof",
    "ca-crv-plastic-beverage-manufacturer-report",
    "March 1, 2028",
    "https://leginfo.legislature.ca.gov/faces/billNavClient.xhtml?bill_id=202520260SB633",
    "Prepare la validación externa de plástico reciclado para envases CRV",
  ],
  [
    "ca-cbep-battery-chemistry-label",
    "ca-cbep-manufacturer",
    "manufacturer’s website",
    "https://calrecycle.ca.gov/electronics/embeddedbatteries/",
    "Identifique al fabricante y la química de la batería de productos cubiertos en California",
  ],
  [
    "ca-covered-video-display-report",
    "ca-covered-video-display-manufacturer",
    "Form 242 for each brand",
    "https://calrecycle.ca.gov/Electronics/Manufacturer/",
    "Presente el informe de dispositivos de pantalla cubiertos en California",
  ],
] as const)("shows %s only for its California activity", (key, activity, note, url, translated) => {
  const profile: BusinessProfile = { ...base, activities: [activity] };
  const result = evaluate(profile, { asOf });
  const item = result.items.find((x) => x.id.endsWith(key));
  expect(item?.description).toContain(note);
  expect([item?.url].flat()).toContain(url);
  if (translated) {
    expect(localize(result, es).items.find((x) => x.id === item?.id)?.title).toBe(translated);
  } else {
    expect(localize(result, es).items.find((x) => x.id === item?.id)?.description).toContain("$18");
  }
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
