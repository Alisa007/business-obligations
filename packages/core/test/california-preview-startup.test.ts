import { describe, expect, it } from "vitest";
import { buildCalendar, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const date = "2026-12-13";
const range = { from: "2027-01-01", to: "2027-12-31" };
const renewals: Record<string, string> = {
  Carlsbad: "Renew Carlsbad business license",
  Fresno: "Renew Fresno business tax certificate",
  "San Francisco": "Renew San Francisco Business Registration Certificate",
  "Los Angeles": "File the Los Angeles annual business tax renewal",
};
const rows = [
  [
    "Carlsbad",
    "San Diego",
    "Apply for a Carlsbad business license",
    "https://www.carlsbadca.gov/departments/finance/business-licenses",
    "Before starting covered business activity",
  ],
  [
    "Fresno",
    "Fresno",
    "Get zoning clearance and apply for a Fresno business tax certificate",
    "https://www.fresno.gov/finance/business-license-and-tax-certificate/",
    "Before opening a covered business location",
  ],
  [
    "San Francisco",
    "San Francisco",
    "Register a new business in San Francisco",
    "https://sftreasurer.org/business/register-business",
    "Within 30 days of commencing business",
  ],
  [
    "Los Angeles",
    "Los Angeles",
    "Register for a Los Angeles Business Tax Registration Certificate",
    "https://finance.lacity.gov/register-new-business",
    "When starting covered business activity in the city",
  ],
] as const;

describe("preview audit city startup and deadline corrections", () => {
  it.each(rows)(
    "keeps %s initial licensing separate from annual upkeep",
    (city, county, title, source, deadline) => {
      const p: BusinessProfile = { state: "CA", county, city, entityType: "llc" };
      const find = (profile: BusinessProfile, match: string) =>
        planLaunch(profile, { startDate: date }).steps.find((step) => step.item.title === match);
      const initial = find(p, title);
      expect(initial).toMatchObject({ phase: "license", item: { frequency: "once", deadline } });
      expect(initial?.item.url).toContain(source);
      expect(initial?.legalDeadline).toBeUndefined();
      expect(localizeText(title, es)).not.toBe(title);
      expect(localizeText(initial?.item.description ?? "", es)).not.toBe(initial?.item.description);
      expect(find({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
      const renewal = find(p, renewals[city]!);
      expect(renewal?.phase).toBe("operate");
      expect(renewal?.dependsOn).toContain(initial?.item.id);
      expect(buildCalendar(p, range).events.some((e) => e.title === title)).toBe(false);
    },
  );

  it("uses January 1 and July 1 for Visalia renewal and distinguishes delinquency cutoffs", () => {
    const p: BusinessProfile = { state: "CA", county: "Tulare", city: "Visalia", entityType: "llc" };
    const cal = buildCalendar(p, range);
    const title = "Renew a Visalia business tax certificate";
    expect(cal.events.filter((event) => event.title === title).map((event) => event.date)).toEqual([
      "2027-01-01",
      "2027-07-01",
    ]);
    const renewal = cal.result.items.find((item) => item.title === title);
    expect(renewal?.description).toContain("last business day of January or July");
    expect(localizeText(renewal?.description ?? "", es)).toContain("último día hábil de enero o de julio");
  });
});
