import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localize, planLaunch, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-17";
const title = "Get or renew your city business license";
const examples = [
  ["Kent", "King", /kentwa\.gov/, /FileLocal.*December 31.*January 1/],
  ["SeaTac", "King", /city-endorsements\/seatac$/, /\$100.*\$50.*\$4,000.*\$150/],
  ["Spokane Valley", "Spokane", /city-endorsements\/spokane-valley$/, /\$25.*\$10.*home business permit/],
  ["Yakima", "Yakima", /city-endorsements\/yakima$/, /\$45.*1,600.*\$12,000/],
  ["Kirkland", "King", /city-endorsements\/kirkland$/, /\$20,000.*\$100 plus \$130/],
  ["Kennewick", "Benton", /city-endorsements\/kennewick$/, /\$55 plus \$5.*\$12,000/],
  ["Auburn", "King", /city-endorsements\/auburn$/, /\$112.*\$4,000.*rental/],
  ["Redmond", "King", /city-endorsements\/redmond$/, /\$160.*\$4,000/],
  ["Marysville", "Snohomish", /city-endorsements\/marysville$/, /\$65.*\$40.*\$4,000/],
  ["Richland", "Benton", /city-endorsements\/richland$/, /\$40 plus \$12.*first two.*\$2 per-unit/],
] as const;

const profile = (city: string, county: string): BusinessProfile => ({
  state: "WA",
  city,
  county,
  entityType: "llc",
});

describe("official Washington municipal license routes", () => {
  it.each(examples)("uses an independently verified route in %s", (city, county, source, facts) => {
    const p = profile(city, county);
    const result = evaluate(p, { asOf });
    const rows = result.items.filter((item) => item.jurisdiction === "city" && item.title === title);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      authority: `City of ${city}`,
      frequency: "annual",
      description: expect.stringMatching(facts),
    });
    expect(rows[0]?.url?.[0]).toMatch(source);
    expect(result.items.some((item) => item.ruleId === "local.business-license")).toBe(false);
    expect(planLaunch(p, { startDate: asOf }).steps.some((step) => step.item.title === title)).toBe(true);
    expect(
      localize(result, es).items.some((item) => item.title === "Obtenga o renueve su licencia municipal"),
    ).toBe(true);
    expect(
      evaluate({ ...p, inUnincorporatedArea: true }, { asOf }).items.some((item) => item.title === title),
    ).toBe(false);
  });

  it("uses the same Auburn endorsement in Pierce County", () => {
    expect(
      evaluate(profile("Auburn", "Pierce"), { asOf }).items.find((item) => item.title === title)?.url?.[0],
    ).toMatch(/city-endorsements\/auburn$/);
  });

  it("uses Kent's actual expiration but does not guess My DOR renewal dates", () => {
    const options = { from: asOf, to: "2027-12-31" };
    const events = buildCalendar(profile("Kent", "King"), options).events.filter(
      (entry) => entry.title === title,
    );
    expect(events.map((entry) => entry.date)).toEqual(["2026-12-31", "2027-12-31"]);
    expect(toICS(events)).toContain("DTSTART;VALUE=DATE:20261231");
    const seatac = profile("SeaTac", "King");
    expect(evaluate(seatac, { asOf }).items.find((item) => item.title === title)?.nextDue).toBeUndefined();
    expect(buildCalendar(seatac, options).events.some((entry) => entry.title === title)).toBe(false);
  });
});
