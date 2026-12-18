import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2027-01-05";
const source =
  "https://www.waterboards.ca.gov/board_decisions/adopted_orders/water_quality/2022/wqo_2022-0057-dwq.pdf";
const profile = {
  state: "CA",
  city: "Fresno",
  county: "Fresno",
  entityType: "llc",
  isFormed: true,
} satisfies BusinessProfile;
const cases = [
  [
    "ca-cgp-linear-start",
    "ca-cgp-linear-start",
    "site-specific Linear Construction Activity Notification",
    "Notifique en SMARTS antes de iniciar un sitio lineal programático",
  ],
  [
    "ca-cgp-linear-close",
    "ca-cgp-linear-close",
    "final stabilization photos",
    "Cierre cada tramo lineal programático terminado",
  ],
  [
    "ca-cgp-cross-region",
    "ca-cgp-cross-region",
    "for each jurisdiction",
    "Presente los documentos de aguas pluviales de obra en cada región",
  ],
  [
    "ca-cgp-waiver-apply",
    "ca-cgp-waiver-apply",
    "erosivity factor below 5",
    "Solicite antes de la obra la exención de erosividad por lluvia",
  ],
  [
    "ca-cgp-waiver-extend",
    "ca-cgp-waiver-extend",
    "before expiration",
    "Actualice la exención de erosividad antes de que venza",
  ],
  [
    "ca-cgp-nona",
    "ca-cgp-nona",
    "No Discharge Technical Report",
    "Documente la ausencia de descarga de aguas pluviales de obra",
  ],
  [
    "ca-cgp-emergency",
    "ca-cgp-emergency",
    "within five calendar days",
    "Informe la obra de emergencia pública que reúna los requisitos",
  ],
  [
    "ca-cgp-municipal-plans",
    "ca-cgp-municipal-plans",
    "within 14 days of municipal approval",
    "Cargue los planes pluviales municipales aprobados para después de la obra",
  ],
  [
    "ca-cgp-swppp-revision",
    "ca-cgp-swppp-revision",
    "does not by itself require",
    "Mantenga el plan pluvial de obra actualizado en SMARTS",
  ],
  [
    "ca-cgp-termination",
    "ca-construction-stormwater-termination",
    "automatically approved 30 calendar days",
    "Solicite el fin de la cobertura pluvial de obras en California",
  ],
] as const;
it.each(cases)("evaluates %s without inferring an event date", (rule, activity, detail, translated) => {
  const input = { ...profile, activities: [activity] };
  const result = evaluate(input, { asOf });
  const item = result.items.find((x) => x.id.endsWith(rule));
  expect(item?.description).toContain(detail);
  expect([item?.url].flat()).toContain(source);
  expect(localize(result, es).items.find((x) => x.id === item?.id)?.title).toBe(translated);
  for (const other of [
    { ...input, activities: [] },
    { ...input, state: "OR" as const, city: "Portland", county: "Multnomah" },
  ]) {
    expect(evaluate(other, { asOf }).items.some((x) => x.id.endsWith(rule))).toBe(false);
  }
  expect(
    buildCalendar(input, { from: asOf, to: "2027-12-31" }).events.some((x) => x.itemId === item?.id),
  ).toBe(false);
});
