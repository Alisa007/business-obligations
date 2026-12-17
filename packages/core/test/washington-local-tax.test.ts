import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localize, planLaunch, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-17";
const window = { from: asOf, to: "2027-12-31" };
const profile = (city: string, county: string): BusinessProfile => ({
  state: "WA",
  city,
  county,
  entityType: "llc",
});
const find = (p: BusinessProfile, title: RegExp) =>
  evaluate(p, { asOf }).items.find((i) => title.test(i.title));
const dates = (p: BusinessProfile, title: RegExp) =>
  buildCalendar(p, window)
    .events.filter((i) => title.test(i.title))
    .map((i) => i.date);

describe("Washington municipal filings and employee requests", () => {
  it("routes the Seattle license to FileLocal and keeps its December expiry out of the tax card", () => {
    const p = profile("Seattle", "King");
    const license = /Seattle business license tax certificate/;
    expect(find(p, license)?.description).toMatch(/FileLocal.*December 31.*\$4,000/);
    expect(dates(p, license)).toEqual(["2026-12-31", "2027-12-31"]);
    expect(evaluate(p, { asOf }).items.some((i) => i.ruleId === "local.business-license")).toBe(false);
    expect(
      planLaunch(p, { startDate: asOf }).steps.some((s) =>
        s.item.title.includes("Seattle business license tax certificate"),
      ),
    ).toBe(true);
    const tax = /File Seattle B&O/;
    expect(find(p, tax)?.description).toMatch(/zero.*\$2 million.*April 30, 2027/);
    expect(find(p, tax)?.nextDue).toBeUndefined();
    expect(dates(p, tax)).toEqual([]);
  });

  it.each([
    ["Bellevue", "King", /File Bellevue business and occupation/, /does not expire.*April 30.*quarterly/],
    [
      "Everett",
      "Snohomish",
      /File Everett business and occupation/,
      /monthly or quarterly.*April 30.*next business day/,
    ],
    ["Renton", "King", /File Renton B&O/, /even if no tax is due.*April 30.*quarterly.*\$500,000/],
  ] as const)("does not assume an assigned B&O period in %s", (city, county, title, description) => {
    const p = profile(city, county);
    expect(find(p, title)?.description).toMatch(description);
    expect(find(p, title)?.nextDue).toBeUndefined();
    expect(dates(p, title)).toEqual([]);
  });

  it("keeps Renton's license separate and makes Vancouver retail tax a check, not a blanket requirement", () => {
    const r = profile("Renton", "King");
    expect(find(r, /Renton business license/)?.description).toMatch(/FileLocal.*expiration/);
    expect(dates(r, /Renton business license/)).toEqual([]);
    const v = profile("Vancouver", "Clark");
    const tax = /Vancouver retail B&O/;
    expect(find(v, tax)).toMatchObject({
      kind: "prompt",
      description: expect.stringMatching(
        /retail sales or retail services.*Localgov.*0.100%.*\$12,500.*\$50,000.*April 15/,
      ),
    });
    expect(dates(v, tax)).toEqual([]);
    expect(
      find(
        { state: "WA", city: "Camas", county: "Clark", entityType: "llc", inUnincorporatedArea: true },
        tax,
      ),
    ).toBeUndefined();
  });

  it.each([
    ["Spokane", "Spokane"],
    ["Vancouver", "Clark"],
  ] as const)(
    "uses the actual state license expiration in %s rather than an issuance anniversary",
    (city, county) => {
      const p = { ...profile(city, county), formationDate: "2026-01-20" };
      const title = new RegExp(`${city} city.*endorsement`);
      expect(find(p, title)?.deadline).toMatch(/expiration printed/);
      expect(find(p, title)?.nextDue).toBeUndefined();
      expect(dates(p, title)).toEqual([]);
    },
  );

  it("exports Tacoma's rolled February date, never a Sunday due date", () => {
    const p = profile("Tacoma", "Pierce");
    const title = /Renew Tacoma general business license/;
    expect(find(p, title)?.nextDue).toBe("2027-02-01");
    const events = buildCalendar(p, { ...window, to: "2028-02-02" }).events.filter((i) =>
      i.title.includes("Renew Tacoma general business license"),
    );
    expect(events.map((i) => i.date)).toEqual(["2027-02-01", "2028-01-31"]);
    const ics = toICS(events);
    expect(ics).toContain("DTSTART;VALUE=DATE:20270201");
    expect(ics).not.toContain("DTSTART;VALUE=DATE:20270131");
  });

  it("shows request-triggered employee protections without inventing dates, in both languages", () => {
    const p = { ...profile("Spokane", "Spokane"), employeeCount: 1 };
    const personnel = /Washington personnel file/;
    const leave = /Washington protected safety leave/;
    expect(find(p, personnel)?.description).toMatch(/free copy within 21 calendar days.*written discharge/);
    expect(find(p, leave)?.description).toMatch(/hate crime.*confidential.*undue hardship/);
    expect(find({ ...p, employeeCount: 0 }, leave)).toBeUndefined();
    expect(dates(p, personnel)).toEqual([]);
    expect(dates(p, leave)).toEqual([]);
    const translated = localize(evaluate(p, { asOf }), es).items;
    expect(
      translated.some(
        (i) => i.title.includes("expediente laboral en Washington") && i.description.includes("21 días"),
      ),
    ).toBe(true);
    expect(
      translated.some(
        (i) =>
          i.title.includes("licencia de seguridad protegida") && i.description.includes("delito de odio"),
      ),
    ).toBe(true);
  });
});
