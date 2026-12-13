import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, toICS } from "../src";
import { es } from "../src/locales/es";
import { parseRRule, toRRule } from "../src/rrule";

const profile = {
  state: "CA",
  city: "San Francisco",
  county: "San Francisco",
  entityType: "llc",
  homeBased: false,
  formationDate: "2024-05-10",
} as const;
const title = "Renew San Francisco Business Registration Certificate";

describe("San Francisco annual business registration weekend rollover", () => {
  it.each([
    ["2026-02-28", "2026-03-02"],
    ["2027-02-28", "2027-03-01"],
    ["2028-02-28", "2028-02-29"],
    ["2027-03-01", "2027-03-01"],
    ["2027-03-02", "2028-02-29"],
  ])("gives the next timely date on or after %s", (asOf, expected) => {
    const item = evaluate(profile, { asOf }).items.find((x) => x.title === title);
    expect(item?.nextDue).toBe(expected);
    expect(item?.recurrence).toBeUndefined();
    expect(localizeText(item?.deadline ?? "", es)).toContain("día hábil");
  });
  it("exports only the rolled date, and preserves a weekday deadline", () => {
    const window = buildCalendar(profile, { from: "2027-02-28", to: "2028-03-02" });
    const events = window.events.filter((x) => x.title === title);
    expect(events.map((x) => x.date)).toEqual(["2027-03-01", "2028-02-29"]);
    expect(toICS(events)).toContain("DTSTART;VALUE=DATE:20270301");
    expect(toICS(events)).not.toContain("DTSTART;VALUE=DATE:20270228");
  });
  it("limits the extension to explicit annual single-date schedules", () => {
    const rule = "FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1;X-WEEKEND=NEXT-MONDAY";
    const patched = parseRRule(rule);
    expect(toRRule(patched.due, patched.frequency)?.rrule).toBe(rule);
    expect(() => parseRRule(rule.replace("BYMONTH=2", "BYMONTH=2,8"))).toThrow();
    expect(() => parseRRule(rule.replace("NEXT-MONDAY", "UNKNOWN"))).toThrow();
    expect(parseRRule(rule.split(";X-WEEKEND")[0]!).due).not.toHaveProperty("weekendRollForward");
  });
});
