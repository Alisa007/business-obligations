import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const cases = [
  [
    "AK",
    "Anchorage",
    "Anchorage",
    "https://dor.alaska.gov/docs/childsupportserviceslibraries/brochures/04-6610-employer-guide-to-reporting-09-2025.pdf",
    "within 20 days",
    "complete a new W-4",
  ],
  [
    "CT",
    "Hartford",
    "Capitol Planning Region",
    "https://business.ct.gov/knowledge-base/articles/new-hire-reporting",
    "within 14 days",
    "requires permission",
  ],
  [
    "DE",
    "Dover",
    "Kent",
    "https://newhire-reporting.com/de-newhire/faq.aspx",
    "within 20 days",
    "past 180 days",
  ],
  [
    "ID",
    "Boise",
    "Ada",
    "https://www.labor.idaho.gov/Businesses/Report-New-Hires/",
    "within 20 days",
    "state unemployment insurance account number",
  ],
  [
    "IL",
    "Chicago",
    "Cook",
    "https://ides.illinois.gov/employer-resources/taxes-reporting/new-hires",
    "within 20 days",
    "independent contractor arrangements",
  ],
  [
    "MI",
    "Lansing",
    "Ingham",
    "https://www.michigan.gov/mdhhs/adult-child-serv/child-sup/resources/employers/new-hire-reporting",
    "within 20 days",
    "Form MI-W4",
  ],
  [
    "MS",
    "Jackson",
    "Hinds",
    "https://www.mdhs.ms.gov/childsupport/employers/",
    "within 15 days",
    "only one day",
  ],
  [
    "NE",
    "Lincoln",
    "Lancaster",
    "https://dhhs.ne.gov/Pages/Child-Support-Employer-New-Hire.aspx",
    "without a minimum compensation threshold",
    "layoff of less than 60 days",
  ],
  [
    "TX",
    "Austin",
    "Travis",
    "https://www.texasattorneygeneral.gov/child-support/employers/new-hire-reporting",
    "20 calendar days",
    "previous 90 days",
  ],
  [
    "VT",
    "Burlington",
    "Chittenden",
    "https://legislature.vermont.gov/statutes/section/33/041/04110",
    "10 calendar days",
    "first day performing paid work",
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
