import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

interface CheckedCounty {
  county: string;
  city: string;
  source: string;
  range: [number, number] | null;
  text: string;
  spanish: string;
  authority?: string;
}

const counties: CheckedCounty[] = [
  {
    county: "Adams",
    city: "West Union",
    source: "https://www.adamscountyhealth.org/servicefees",
    range: [25, 1428],
    text: "Fixed commercial $146–$1,428",
    spanish: "Comercial fijo $146–$1,428",
  },
  {
    county: "Allen",
    city: "Lima",
    source:
      "https://www.allencountypublichealth.org/wp-content/uploads/2026/01/2026-UNIFORM-SYSTEM-OF-FEES-ALL-PROGRAMS.pdf",
    range: [28.73, 1115],
    text: "$133–$1,115",
    spanish: "Licencias fijas 2026 $133–$1,115",
  },
  {
    county: "Ottawa",
    city: "Port Clinton",
    source:
      "https://www.co.ottawa.oh.us/DocumentCenter/View/5928/2026-Complete-FS-Plan-Submission-Application-Packet-PDF",
    range: [29.14, 892.44],
    text: "separate plan review",
    spanish: "revisión de planos aparte",
  },
  {
    county: "Clark",
    city: "Springfield",
    source: "https://ccchd.com/wp-content/uploads/2026/10/101526-BOH-Packet-2.pdf",
    range: [21.8, 1201],
    text: "effective December 1, 2026",
    spanish: "vigentes desde el 1 de diciembre de 2026",
    authority: "Clark County Health Department",
  },
  {
    county: "Fulton",
    city: "Wauseon",
    source: "https://fultoncountyhealthdept.com/home/public-notice",
    range: [25.15, 1194],
    text: "plan review $216",
    spanish: "revisión de planos $216",
  },
  {
    county: "Jefferson",
    city: "Steubenville",
    source: "https://jchealth.com/fee-schedule/",
    range: [12.06, 1344.04],
    text: "plan review 35% of local fee",
    spanish: "revisión de planos 35% de la tarifa local",
    authority: "Jefferson County General Health District",
  },
  {
    county: "Shelby",
    city: "Sidney",
    source: "https://shelbycountyhealthdept.org/enviornmental-health/",
    range: null,
    text: "confirm current fees",
    spanish: "confirme las tarifas vigentes",
    authority: "Sidney-Shelby County Health Department",
  },
  {
    county: "Henry",
    city: "Napoleon",
    source: "https://henrycohd.org/wp-content/uploads/2025/12/12.17.2025EH-Fees_2025-1.pdf",
    range: [25, 937.54],
    text: "fixed $179.26–$937.54",
    spanish: "fijas $179.26–$937.54",
  },
  {
    county: "Logan",
    city: "Bellefontaine",
    source: "https://www.loganhealthohio.gov/fee-schedule",
    range: [30, 998],
    text: "$100/event",
    spanish: "$100/evento",
  },
  {
    county: "Scioto",
    city: "Lucasville",
    source: "https://webgen1files.revize.com/sciotocountyhealthoh/2025%20Food%20Fees.pdf",
    range: null,
    text: "Final 2025 schedule",
    spanish: "Tabla final 2025",
  },
];

it.each(counties)(
  "corrects the actual $county County food license without moving its date or scope",
  (row) => {
    const profile: BusinessProfile = {
      state: "OH",
      county: row.county,
      city: row.city,
      entityType: "llc",
      isFormed: true,
      naics: "722511",
      activities: ["food-service"],
    };
    const result = evaluate(profile, { asOf: "2026-12-31" });
    const item = result.items.find((entry) => entry.title.includes(`${row.county} County food license`));
    expect(item).toBeDefined();
    expect(item?.jurisdiction).toBe("county");
    expect(item?.url).toContain(row.source);
    expect(item?.cost.note).toContain(row.text);
    expect(item?.penalty).toMatchObject({
      basis: "percent",
      rate: 25,
      note: "25% of the local fee for late renewal.",
    });
    if (row.authority) {
      expect(item?.authority).toBe(row.authority);
    }
    if (row.range) {
      expect(item?.cost).toMatchObject({ basis: "varies", min: row.range[0], max: row.range[1] });
    } else {
      expect(item?.cost.min).toBeUndefined();
      expect(item?.cost.max).toBeUndefined();
    }
    const translated = localize(result, es).items.find((entry) => entry.id === item?.id);
    expect(translated?.cost.note).toContain(row.spanish);
    expect(translated?.url).toContain(row.source);
    const dates = buildCalendar(profile, { from: "2026-12-31", to: "2027-04-01" }).events;
    expect(dates.filter((event) => event.itemId === item?.id).map((event) => event.date)).toEqual([
      "2027-03-01",
    ]);
    expect(toICS(dates)).toContain("DTSTART;VALUE=DATE:20270301");
    const ordinary: BusinessProfile = { ...profile, activities: [], naics: "541611" };
    expect(evaluate(ordinary, { asOf: "2026-12-31" }).items.some((entry) => entry.id === item?.id)).toBe(
      false,
    );
    const outside: BusinessProfile = { ...profile, state: "IN", county: "Hamilton", city: "Noblesville" };
    expect(evaluate(outside, { asOf: "2026-12-31" }).items.some((entry) => entry.id === item?.id)).toBe(
      false,
    );
  },
);
