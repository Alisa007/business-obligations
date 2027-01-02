import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

interface CountyCase {
  county: string;
  city: string;
  source: string;
  range?: [number, number];
  english: string;
  spanish: string;
  description?: boolean;
  excludes?: string[];
}
const cases: CountyCase[] = [
  {
    county: "Warren",
    city: "Lebanon",
    source: "https://warrencohealthoh.gov/environmental/environmental-health-fees",
    range: [17.95, 1328],
    english: "2027 risk-based fees",
    spanish: "tarifas de 2027 según riesgo",
    description: true,
  },
  {
    county: "Tuscarawas",
    city: "Dover",
    source: "https://www.tchdnow.org/permits-and-licenses/food-safety-program/",
    english: "2027 local fixed $295–$1,764",
    spanish: "Tarifas locales 2027 fijas $295–$1,764",
  },
  {
    county: "Greene",
    city: "Xenia",
    source: "https://www.greenecophoh.gov/environmental-health/food-safety/proposed-food-operations-review",
    english: "Commercial fixed plan review $400",
    spanish: "Revisión de local comercial fijo $400",
  },
  {
    county: "Miami",
    city: "Troy",
    source:
      "https://www.miamicountyhealth.net/pdf/food-safety/NCCNAJG2KFB6BHNEN4S-2026-Plan-Review-Packet.pdf",
    english: "separate plan review $100–$500",
    spanish: "revisión aparte $100–$500",
  },
  {
    county: "Clinton",
    city: "Wilmington",
    source: "https://www.clintoncountyohiohealth.gov/fees-forms-permits",
    english: "2025 mobile packet",
    spanish: "paquete móvil de 2025",
  },
  {
    county: "Coshocton",
    city: "Coshocton",
    source: "https://www.coshoctoncounty.net/health/wp-content/uploads/sites/16/2026/01/2026-Food-Fees.pdf",
    range: [29, 1357],
    english: "plan review $225–$450",
    spanish: "revisión $225–$450",
  },
  {
    county: "Crawford",
    city: "Bucyrus",
    source: "https://crawfordhealth.org/wp-content/uploads/2026/02/2026-Environmental-Health-Fees.pdf",
    range: [36.33, 1269.52],
    english: "plan review 30% of local fee",
    spanish: "Revisión nueva/remodelación 30% de la tarifa local",
  },
  {
    county: "Meigs",
    city: "Pomeroy",
    source: "https://meigs-health.com/wp-content/uploads/2025/10/2026-Environmental-Health-Fees.pdf",
    range: [24.81, 923],
    english: "50% of local fee new/25% remodel",
    spanish: "50% de tarifa local nueva/25% remodelación",
  },
  {
    county: "Washington",
    city: "Beverly",
    source: "https://www.washingtongov.org/686/Food-Service-Operation",
    range: [40, 1421],
    english: "fixed plan review $150",
    spanish: "revisión de locales fijos $150",
    excludes: ["Marietta", "Belpre"],
  },
  {
    county: "Trumbull",
    city: "Cortland",
    source: "https://tcchd.org/tcbh_environmental.html",
    english: "Outside the city of Warren",
    spanish: "Fuera de la ciudad de Warren",
    description: true,
    excludes: ["Warren"],
  },
];

it.each(cases)("retains $county actual source, fee and geography", (row) => {
  const p: BusinessProfile = {
    state: "OH",
    county: row.county,
    city: row.city,
    entityType: "llc",
    isFormed: true,
    naics: "722511",
    activities: ["food-service"],
  };
  const r = evaluate(p, { asOf: "2026-12-31" });
  const item = r.items.find((x) => x.title.includes(row.county + " County food license"));
  expect(item?.url).toContain(row.source);
  expect(item?.penalty).toMatchObject({ basis: "percent", rate: 25 });
  expect(item?.penalty).not.toHaveProperty("percentPerMonth");
  const tr = localize(r, es).items.find((x) => x.id === item?.id);
  expect(tr?.url).toContain(row.source);
  expect(row.description ? item?.description : item?.cost.note).toContain(row.english);
  expect(row.description ? tr?.description : tr?.cost.note).toContain(row.spanish);
  expect(item?.cost.min).toBe(row.range?.[0]);
  expect(item?.cost.max).toBe(row.range?.[1]);
  const events = buildCalendar(p, { from: "2026-12-31", to: "2027-04-01" }).events;
  expect(events.filter((x) => x.itemId === item?.id).map((x) => x.date)).toEqual(["2027-03-01"]);
  expect(toICS(events)).toContain("DTSTART;VALUE=DATE:20270301");
  expect(evaluate({ ...p, naics: "541611", activities: [] }).items.some((x) => x.id === item?.id)).toBe(
    false,
  );
  expect(
    evaluate({ ...p, state: "IN", county: "Hamilton", city: "Noblesville" }).items.some((x) =>
      x.url?.includes(row.source),
    ),
  ).toBe(false);
  for (const city of row.excludes ?? []) {
    expect(evaluate({ ...p, city, inUnincorporatedArea: false }).items.some((x) => x.id === item?.id)).toBe(
      false,
    );
    expect(evaluate({ ...p, city, inUnincorporatedArea: true }).items.some((x) => x.id === item?.id)).toBe(
      true,
    );
    expect(
      buildCalendar(
        { ...p, city, inUnincorporatedArea: false },
        { from: "2026-12-31", to: "2027-04-01" },
      ).events.some((x) => x.itemId === item?.id),
    ).toBe(false);
  }
});
