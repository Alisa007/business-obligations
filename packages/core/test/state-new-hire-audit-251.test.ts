import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const cases = [
  [
    "AL",
    "Montgomery",
    "Montgomery",
    "https://workforce.alabama.gov/employers/new-hires/",
    "within 7 days",
    "does not require reporting independent contractors",
  ],
  [
    "AZ",
    "Phoenix",
    "Maricopa",
    "https://des.az.gov/services/child-and-family/child-support/employers",
    "reside or work in Arizona",
    "unpaid leave",
  ],
  [
    "GA",
    "Atlanta",
    "Fulton",
    "https://dol.georgia.gov/faqs-employers/employers-faqs-laws-and-regulations",
    "within 10 days",
    "only one day",
  ],
  [
    "IA",
    "Des Moines",
    "Polk",
    "https://workforce.iowa.gov/employers/unemployment-insurance/reporting-hires",
    "within 15 days",
    "six consecutive weeks",
  ],
  [
    "IN",
    "Indianapolis",
    "Marion",
    "https://www.in.gov/dwd/indiana-unemployment/employers/employer-guide/unemployer-insurance-employer-guide/new-hire-reporting/",
    "electronically",
    "within 20 days",
  ],
  [
    "ME",
    "Portland",
    "Cumberland",
    "https://legislature.maine.gov/statutes/19-A/title19-Asec2154.html",
    "earlier of contracting",
    "at least $2,500",
  ],
  [
    "MN",
    "Minneapolis",
    "Hennepin",
    "https://dcyf.mn.gov/work-employers",
    "20 calendar days",
    "voluntary for private employers",
  ],
  [
    "NH",
    "Manchester",
    "Hillsborough",
    "https://gc.nh.gov/rsa/html/XXIII/282-A/282-A-117-a.htm",
    "exceeds $2,500",
    "starts on the contract date",
  ],
  [
    "RI",
    "Providence",
    "Providence",
    "https://ocss.ri.gov/employer-info/new-hire-reporting",
    "within 14 days",
    "twice-monthly",
  ],
  [
    "WA",
    "Seattle",
    "King",
    "https://www.dshs.wa.gov/family-food-and-housing-services/child-support/employer-resources/new-hire-reporting",
    "within 20 days",
    "different federal employer identification number",
  ],
] as const;

it.each(cases)(
  "keeps %s new-hire guidance tied to its own state deadline and agency",
  (state, city, county, url, timing, condition) => {
    const profile: BusinessProfile = { state, city, county, entityType: "llc", employeeCount: 1 };
    const result = evaluate(profile, { asOf: "2026-12-15" });
    const item = result.items.find((row) => row.title.includes("new hire directory"));
    expect(item?.description).toContain(timing);
    expect(item?.description).toContain(condition);
    expect(item?.url).toEqual([url]);
    expect(item?.provenance.sources).toContain(url);
    expect(item?.frequency).toBe("per_event");
    expect(item?.due).toBeUndefined();
    expect(localizeText(item!.description, es)).not.toBe(item!.description);
    expect(
      buildCalendar(profile, { from: "2026-12-15", to: "2027-02-01" }).events.some(
        (row) => row.itemId === item?.id,
      ),
    ).toBe(false);
    expect(
      evaluate({ ...profile, employeeCount: 0 }).items.some((row) =>
        row.title.includes("new hire directory"),
      ),
    ).toBe(false);
  },
);
