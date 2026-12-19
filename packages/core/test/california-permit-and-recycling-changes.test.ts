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
    "ca-used-oil-claim-deadline",
    "ca-used-oil-incentive-claim",
    "within 45 days",
    "https://calrecycle.ca.gov/usedoil/claims/",
    "Solicite el incentivo de aceite usado de California por trimestre",
  ],
  [
    "ca-lubricating-oil-fee-return",
    "ca-lubricating-oil-first-title",
    "last day of the month",
    "https://calrecycle.ca.gov/oilrecyclingfeeprogram/",
    "Presente la declaración de reciclaje de lubricantes de California",
  ],
  [
    "ca-motor-oil-cdfa-dealer-fee",
    "ca-cdfa-first-motor-oil-sale",
    "within 30 days",
    "https://www.cdfa.ca.gov/dms/docs/publications/2024/FRM_Chapter_8_Sections_4300-4309.pdf#page=6",
    "Remita el cargo separado para distribuidores de aceite de motor en California",
  ],
  [
    "ca-major-tire-facility-assurance",
    "ca-major-waste-tire-facility",
    "funded financial assurance",
    "https://calrecycle.ca.gov/tires/enforcement/regstatus/",
    "Mantenga las garantías de una instalación mayor de neumáticos usados de California",
  ],
  [
    "ca-waste-tire-five-year-review",
    "ca-permitted-waste-tire-operator",
    "before the five-year anniversary",
    "https://www2.calrecycle.ca.gov/Docs/Web/120138#page=486",
    "Presente los documentos de revisión del permiso de neumáticos en California",
  ],
  [
    "ca-major-waste-tire-closure",
    "ca-major-waste-tire-facility-closing",
    "120 days before anticipated closure",
    "https://govt.westlaw.com/calregs/Document/IA3CE2BD85B4D11EC976B000D3A7C4BC3?viewType=FullText",
    "Presente el plan actualizado de cierre de una instalación mayor de neumáticos",
  ],
  [
    "ca-cgp-schedule-change",
    "ca-cgp-change-construction-dates",
    "14 days before the modified",
    "https://www.waterboards.ca.gov/water_issues/programs/stormwater/construction/docs/2022-0057-dwq-with-attachments/cgp2022_order.pdf#page=21",
    "Actualice las fechas de obra en el permiso de California",
  ],
  [
    "ca-cgp-acreage-change",
    "ca-cgp-change-disturbed-area",
    "before adding disturbed acreage",
    "https://www.waterboards.ca.gov/water_issues/programs/stormwater/construction/docs/2022-0057-dwq-with-attachments/cgp2022_order.pdf#page=23",
    "Actualice la superficie alterada en el permiso de obra de California",
  ],
  [
    "ca-cgp-ownership-transfer",
    "ca-cgp-project-ownership-change",
    "coverage does not transfer",
    "https://www.waterboards.ca.gov/water_issues/programs/stormwater/construction/docs/2022-0057-dwq-with-attachments/cgp2022_order.pdf#page=23",
    "Obtenga nueva cobertura de aguas pluviales de California al cambiar de dueño",
  ],
  [
    "ca-cgp-inactive-change",
    "ca-cgp-project-suspension",
    "suspended for at least 30 days",
    "https://www.waterboards.ca.gov/water_issues/programs/stormwater/construction/docs/2022-0057-dwq-with-attachments/cgp2022_order.pdf#page=24",
    "Solicite el estado inactivo para una obra en pausa en California",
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
