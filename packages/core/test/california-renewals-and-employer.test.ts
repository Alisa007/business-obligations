import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const profile = (city: string, county: string, extra?: Partial<BusinessProfile>): BusinessProfile => ({
  city,
  county,
  state: "CA",
  entityType: "llc",
  employeeCount: 3,
  ...extra,
});
const asOf = { asOf: "2026-12-09" };
const window = { from: "2027-01-01", to: "2027-12-31" };
const items = (p: BusinessProfile) => evaluate(p, asOf).items;
const step = (p: BusinessProfile, label: string) =>
  items(p).find((i) => i.title.toLowerCase().includes(label.toLowerCase()));
const employer = (p: BusinessProfile, id: string) => items(p).find((i) => i.id.endsWith(`:${id}`));

describe("California tax renewal and incident checklists", () => {
  it.each([
    [
      "San Jose",
      "Santa Clara",
      "San José Business Tax Certificate",
      /legally due when business begins.*90 days.*15th/,
    ],
    [
      "San Diego",
      "San Diego",
      "San Diego Business Tax Certificate",
      /due when business begins.*15-day.*first day of the month/,
    ],
    [
      "Sacramento",
      "Sacramento",
      "Pay Sacramento business operations tax",
      /pay annually.*first day of the quarter.*not make every business pay quarterly/,
    ],
    [
      "Santa Clara",
      "Santa Clara",
      "Santa Clara Business Tax Certificate",
      /at certificate expiration.*30-day grace period.*not the legal due date/,
    ],
  ])("stores %s's actual rule without guessing an account date", (city, county, label, explanation) => {
    const p = profile(city, county);
    const item = step(p, label);
    expect(item?.ruleId).toBe("local.seeded-city");
    expect(item?.description).toMatch(explanation);
    expect(item?.due).toEqual({ type: "relative", from: "assigned" });
    expect(item?.nextDue).toBeUndefined();
    expect(toICS(buildCalendar(p, window).events)).not.toContain(item?.title ?? label);
  });

  it("separates Oakland's initial fee from its dated annual business renewal", () => {
    const p = profile("Oakland", "Alameda");
    const initial = step(p, "Apply for a new Oakland Business Tax Certificate");
    const renewal = step(p, "Renew Oakland Business Tax Certificate");
    expect(initial?.description).toMatch(/initial registration.*within 30 days/);
    expect(initial?.nextDue).toBeUndefined();
    expect(renewal?.description).toContain("on or before March 1");
    expect(renewal?.nextDue).toBe("2027-03-01");
    const ics = toICS(buildCalendar(p, window).events);
    expect(ics).toContain("Renew Oakland Business Tax Certificate");
    expect(ics).not.toContain("Apply for a new Oakland Business Tax Certificate");
  });

  it("adds an undated Oakland rent registry check for likely residential landlords only", () => {
    const key = "annual residential rent registry";
    const p = profile("Oakland", "Alameda", { naics: "531110" });
    const rule = step(p, key);
    expect(rule?.kind).toBe("prompt");
    expect(rule?.description).toMatch(/ordinarily by March 1; check this year/);
    expect(rule?.due).toBeUndefined();
    expect(step(profile("Oakland", "Alameda", { naics: "531120" }), key)).toBeUndefined();
    expect(step(profile("Berkeley", "Alameda", { naics: "531110" }), key)).toBeUndefined();
    expect(step(profile("Oakland", "Alameda", { activities: ["residential-rental"] }), key)).toBeDefined();
  });

  it("keeps incident and payroll rules event-driven and localized", () => {
    const p = profile("Oakland", "Alameda");
    const result = evaluate(p, asOf);
    const spanish = localize(result, es);
    const ics = toICS(buildCalendar(p, window).events);
    for (const [id, description] of Object.entries({
      "ca.cal-osha-serious-incident-reporting":
        /immediately, within eight hours.*silicosis.*Public Health within 24 hours/,
      "ca.workers-comp-claim-form": /DWC 1 claim form within one working day/,
      "ca.workplace-detention-emergency-contact": /opt in.*March 30, 2026.*actual knowledge/,
      "ca.nonexempt-overtime-hours": /after eight hours.*40 in a workweek.*after 12 hours/,
    })) {
      const check = employer(p, id);
      expect(check?.description).toMatch(description);
      expect(check?.due).toBeUndefined();
      expect(spanish.items.find((i) => i.id === check?.id)?.title).not.toBe(check?.title);
      expect(ics).not.toContain(check?.title ?? "missing employment step");
      expect(employer({ ...p, employeeCount: 0 }, id)).toBeUndefined();
    }
    expect(employer(p, "ca.workers-comp-claim-form")?.formId).toBe("DWC 1");
  });
});
