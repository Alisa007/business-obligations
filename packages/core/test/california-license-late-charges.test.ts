import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-22";
const window = { from: "2027-01-01", to: "2027-12-31" };
const cases = [
  [
    "Lakeport",
    "Lake",
    "Obtain a Lakeport business license or tax certificate",
    ["50%", "5 p.m.", "July 31"],
    "31 de julio",
    "47774065",
    "2027-07-31",
  ],
  [
    "Live Oak",
    "Sutter",
    "Obtain and renew a Live Oak business license",
    ["10%", "50%", "100%", "1%"],
    "segundo y tercer mes",
    "43400412",
    null,
  ],
  ["Loomis", "Placer", "Obtain and renew a Loomis business license", ["10%", "50%"], "50%", "44175613", null],
  [
    "Palos Verdes Estates",
    "Los Angeles",
    "Obtain a Palos Verdes Estates business license",
    ["10%", "50%", "five days"],
    "cinco días",
    "49085848",
    "2027-01-31",
  ],
  [
    "Point Arena",
    "Mendocino",
    "Obtain a Point Arena business license or tax certificate",
    ["20%", "40%", "60%", "3 p.m."],
    "final de marzo",
    "42538015",
    "2027-01-31",
  ],
  [
    "Rancho Mirage",
    "Riverside",
    "Obtain a Rancho Mirage business license or tax certificate",
    ["50%", "30 days", "60 days", "10%", "100%"],
    "60 días",
    "43297558",
    null,
  ],
  [
    "San Carlos",
    "San Mateo",
    "Obtain a San Carlos business license or tax certificate",
    ["15 days", "20%", "100%"],
    "15 días",
    "51837782",
    null,
  ],
  [
    "San Juan Bautista",
    "San Benito",
    "Obtain a San Juan Bautista business license",
    ["June 1", "25%", "50%"],
    "categoría anterior",
    "50522913",
    null,
  ],
  ["Seaside", "Monterey", "Obtain and renew a Seaside business license", ["50%"], "50%", "50700585", null],
  [
    "Trinidad",
    "Humboldt",
    "Obtain a Trinidad business license or tax certificate",
    ["10%", "50%", "July 31"],
    "31 de julio",
    "51864149",
    "2027-07-01",
  ],
] as const;

it.each(cases)(
  "shows verified bilingual license late charges in %s",
  (city, county, title, facts, spanish, source, due) => {
    const p: BusinessProfile = {
      state: "CA",
      city,
      county,
      entityType: "llc",
      isFormed: true,
      inUnincorporatedArea: false,
    };
    const plan = evaluate(p, { asOf });
    const item = plan.items.find((entry) => entry.title === title);
    expect(item?.penalty?.basis).toBe("schedule");
    for (const fact of facts) {
      expect(item?.penalty?.note).toContain(fact);
    }
    expect(item?.url.some((url) => url.includes(source))).toBe(true);
    const translated = localize(plan, es).items.find((entry) => entry.id === item?.id);
    expect(translated?.penalty?.note).toContain(spanish);
    expect(translated?.penalty?.note).not.toBe(item?.penalty?.note);
    const events = buildCalendar(p, window).events.filter((event) => event.title === title);
    if (due) {
      expect(item?.nextDue).toBe(due);
      expect(events).toHaveLength(1);
      expect(toICS(events)).toContain(due.replaceAll("-", ""));
    } else {
      expect(item?.nextDue).toBeUndefined();
      expect(events).toHaveLength(0);
    }
    expect(
      evaluate({ ...p, city: "Unincorporated", inUnincorporatedArea: true }, { asOf }).items.some(
        (entry) => entry.title === title,
      ),
    ).toBe(false);
  },
);
