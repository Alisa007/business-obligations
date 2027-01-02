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
  penalty?: boolean;
}

const cases: CountyCase[] = [
  {
    county: "Hocking",
    city: "Logan",
    source: "https://www.hockingcountyhealthdepartment.com/pdf/2026-Health-Department-Fees.pdf",
    range: [31.08, 1281],
    english: "2026 fixed $285–$1,281",
    spanish: "Fijas 2026 $285–$1,281",
  },
  {
    county: "Gallia",
    city: "Gallipolis",
    source: "https://galliacohealth.gov/env-health-fees/",
    range: [12.42, 1441],
    english: "temporary $32/day",
    spanish: "temporal $32/día",
  },
  {
    county: "Huron",
    city: "Norwalk",
    source: "https://www.huroncohealth.com/_files/ugd/4b833f_cc8ca05ba7c0450d8127539476881136.pdf",
    english: "From January 1, 2027, local fixed $289.54–$1,415.30",
    spanish: "Desde el 1 de enero de 2027, tarifas locales fijas $289.54–$1,415.30",
  },
  {
    county: "Mercer",
    city: "Celina",
    source: "https://mchdohio.org/environmental-health/fee-schedule/",
    range: [21, 778],
    english: "vending $21",
    spanish: "máquinas $21",
  },
  {
    county: "Putnam",
    city: "Ottawa",
    source: "https://putnamhealth.com/wp-content/uploads/2025/09/2026-EH-Fees-on-Letterhead.pdf",
    english: "Confirm 2027 fees",
    spanish: "Confirme las tarifas de 2027",
  },
  {
    county: "Seneca",
    city: "Tiffin",
    source: "https://senecahealthdept.org/environmental-health/food-safety-facility-inspection-reports/",
    english: "3 business days",
    spanish: "3 días hábiles",
  },
  {
    county: "Lawrence",
    city: "Ironton",
    source: "https://www.lawcohd.org/food-safety",
    english: "The 2026 link still opens 2025",
    spanish: "El enlace de 2026 aún abre 2025",
  },
  {
    county: "Hardin",
    city: "Kenton",
    source: "https://hardinhealth.org/wp-content/uploads/2018/06/Mobile-Food-Online-Packet-1.pdf",
    english: "State law: 25% of the local fee",
    spanish: "Ley estatal: 25% de la tarifa local",
    penalty: true,
  },
  {
    county: "Columbiana",
    city: "Lisbon",
    source: "https://www.columbiana-health.org/wp-content/uploads/Food-Service-Fees-Effective-2-1-26.pdf",
    range: [19.37, 1239],
    english: "vending $19.37",
    spanish: "máquinas $19.37",
  },
  {
    county: "Erie",
    city: "Sandusky",
    source: "https://eriehealthohio.com/forms-codes/",
    range: [24.24, 1580],
    english: "fixed $320–$1,580",
    spanish: "fijas $320–$1,580",
  },
];

it.each(cases)("preserves $county source, exact fees, role and renewal calendar", (row) => {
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
  expect(row.penalty ? item?.penalty?.note : item?.cost.note).toContain(row.english);
  expect(row.penalty ? tr?.penalty?.note : tr?.cost.note).toContain(row.spanish);
  if (row.range) {
    expect(item?.cost).toMatchObject({ basis: "varies", min: row.range[0], max: row.range[1] });
  } else {
    expect(item?.cost.min).toBeUndefined();
    expect(item?.cost.max).toBeUndefined();
  }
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
});
