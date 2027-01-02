import { buildCalendar, evaluate, findCity, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import { expect, it } from "vitest";

const asOf = "2027-01-01";
const cases = [
  ["Richmond", "Contra Costa", "ARTVIIBU_CH7.88UNTROCTA"],
  ["Santa Maria", "Santa Barbara", "43635025"],
  ["San Marcos", "San Diego", "TIT3RETA_CH3.16TROCTA"],
  ["Davis", "Yolo", "44636365"],
  ["Union City", "Alameda", "43306501"],
  ["Encinitas", "San Diego", "44476070"],
  ["Holtville", "Imperial", "48106403"],
  ["West Hollywood", "Los Angeles", "43903434"],
  ["Malibu", "Los Angeles", "44331872"],
  ["El Centro", "Imperial", "CH25TA"],
] as const;

it.each(cases)(
  "uses %s's specific municipal penalty law, not the generic estimate",
  (city, county, source) => {
    const p: BusinessProfile = {
      state: "CA",
      city,
      county,
      entityType: "llc",
      isFormed: true,
      naics: "721110",
      activities: ["hotel", "lodging"],
      inUnincorporatedArea: false,
    };
    const seed = findCity("CA", city, county)?.items.find(
      (x) => x.obligationType === "lodging_tax" && x.penalty?.basis === "percent" && x.penalty.rate === 20,
    );
    expect(seed).toBeDefined();
    const result = evaluate(p, { asOf });
    const i = result.items.find((x) => x.title === seed?.title && x.jurisdiction === "city");
    expect(i?.penalty?.note).toContain("0.5%");
    expect(i?.penalty?.note).toContain("25%");
    expect(i?.url?.some((u) => u.includes(source))).toBe(true);
    expect(i?.url?.some((u) => u.includes("gocodebook.com"))).toBe(false);
    const localized = localize(result, es).items[result.items.findIndex((x) => x.title === i?.title)];
    expect(localized?.penalty?.note).toContain("0,5%");
    expect(localized?.penalty?.note).toContain("25%");
    expect(i?.penalty?.note).toContain("another 10% if unpaid after 30 days");
    expect(i?.penalty?.note).toContain("excluding penalties");
    const adjacent = evaluate({ ...p, inUnincorporatedArea: true }, { asOf });
    expect(adjacent.items.some((x) => x.title === i?.title)).toBe(false);
    expect(
      evaluate({ ...p, naics: "541511", activities: [] }, { asOf }).items.some((x) => x.title === i?.title),
    ).toBe(false);
    const events = buildCalendar(p, { from: asOf, to: "2027-12-31" }).events;
    if (city === "West Hollywood") {
      // The city explicitly directs hotels to report each month by the last day of the next month.
      // Preserve its pre-existing recurrence; the penalty correction must not add or remove dates.
      expect(events.filter((e) => e.itemId === i?.id).map((e) => e.date)).toEqual([
        "2027-01-31",
        "2027-02-28",
        "2027-03-31",
        "2027-04-30",
        "2027-05-31",
        "2027-06-30",
        "2027-07-31",
        "2027-08-31",
        "2027-09-30",
        "2027-10-31",
        "2027-11-30",
        "2027-12-31",
      ]);
      const unfolded = toICS(events, { calendarName: "Audit" }).replace(/\r\n[ \t]/g, "");
      expect(unfolded).toContain(i?.title);
      expect(unfolded).toContain("0.5% interest per month");
      expect(unfolded).toContain("DTSTART;VALUE=DATE:20270131");
    } else {
      expect(events.some((e) => e.itemId === i?.id)).toBe(false);
      expect(toICS(events, { calendarName: "Audit" })).not.toContain(i?.title);
    }
  },
);
