import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localize, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const asOf = "2026-12-17";
const title = "Get or renew your city business license";
const cases = [
  ["Olympia", "Thurston", "olympia", /\$0 through \$4,000.*\$30.*does not remove/],
  ["Bremerton", "Kitsap", "bremerton", /\$75.*\$4,000.*no city fee/],
  ["Lakewood", "Pierce", "lakewood", /\$90.*\$4,000.*no general endorsement/],
  ["Puyallup", "Pierce", "puyallup", /\$12,000.*\$75.*\$300.*\$500.*part-time/],
  ["Lynnwood", "Snohomish", "lynnwood", /\$166.*\$133.*\$64.*14 hours.*\$124.*\$40/],
  ["Bothell", "King", "bothell", /\$12,000.*\$94.*qualifying paid leave/],
  ["Wenatchee", "Chelan", "wenatchee", /building walk-through.*\$2,000.*\$4,000/],
  ["Edmonds", "Snohomish", "edmonds", /\$186.87.*\$74.75.*\$149.50.*floor plan/],
  ["Sammamish", "King", "sammamish", /\$15.*\$4,000.*no general endorsement/],
  ["Pasco", "Franklin", "pasco", /\$4,000.*\$80 plus \$20.*1,920.*For-hire drivers/],
] as const;
const profile = (city: string, county: string): BusinessProfile => ({
  state: "WA",
  city,
  county,
  entityType: "llc",
});

describe("Washington city endorsement fees and routes", () => {
  it.each(cases)(
    "uses verified local details and the assigned expiration in %s",
    (city, county, slug, details) => {
      const p = profile(city, county);
      const result = evaluate(p, { asOf });
      const rows = result.items.filter((i) => i.title === title);
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({
        authority: `City of ${city}`,
        frequency: "annual",
        url: [`https://dor.wa.gov/manage-business/city-endorsements/${slug}`],
        description: expect.stringMatching(details),
      });
      expect(rows[0]?.nextDue).toBeUndefined();
      expect(result.items.some((i) => i.ruleId === "local.business-license")).toBe(false);
      expect(planLaunch(p, { startDate: asOf }).steps.some((s) => s.item.title === title)).toBe(true);
      expect(buildCalendar(p, { from: asOf, to: "2027-12-31" }).events.some((i) => i.title === title)).toBe(
        false,
      );
      const translated = localize(result, es).items.find(
        (i) => i.title === "Obtenga o renueve su licencia municipal",
      );
      expect(translated?.description).toContain("Use My DOR y renueve");
      expect(
        evaluate({ ...p, inUnincorporatedArea: true }, { asOf }).items.some((i) => i.title === title),
      ).toBe(false);
    },
  );

  it("uses the same Bothell route in both counties", () => {
    const item = evaluate(profile("Bothell", "Snohomish"), { asOf }).items.find((i) => i.title === title);
    expect(item?.url?.[0]).toBe("https://dor.wa.gov/manage-business/city-endorsements/bothell");
  });
});
