import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import { expect, it } from "vitest";

// state-new-hire-audit-250.test.ts
{
  const cases = [
    ["MA", "Boston", "Suffolk", "https://www.mass.gov/how-to/report-new-hires", "14 days"],
    [
      "NJ",
      "Trenton",
      "Mercer",
      "https://www.nj.gov/treasury/revenue/pdf/Legacy-Reg-Form.pdf#page=27",
      "15 days",
    ],
    [
      "OR",
      "Portland",
      "Multnomah",
      "https://www.doj.state.or.us/child-support/for-employers/report-new-hires/",
      "more than 20 days",
    ],
    [
      "OH",
      "Columbus",
      "Franklin",
      "https://codes.ohio.gov/ohio-revised-code/section-3121.893",
      "less than $2,500",
    ],
    [
      "FL",
      "Miami",
      "Miami-Dade",
      "https://servicesforemployers.floridarevenue.com/Pages/how_to_report.aspx",
      "$600 or more",
    ],
    ["NY", "Albany", "Albany", "https://www.tax.ny.gov/bus/wt/newhire.htm", "exceeding $2,500"],
    [
      "VA",
      "Arlington",
      "Arlington",
      "https://www.dss.virginia.gov/empowering-families/employer-resources/reporting-new-hires-in-virginia/",
      "start of the contract",
    ],
    [
      "CO",
      "Denver",
      "Denver",
      "https://childsupport.colorado.gov/new-hire-reporting",
      "first regularly scheduled payroll",
    ],
    ["WI", "Madison", "Dane", "https://dwd.wisconsin.gov/ui/employer/newhire", "more than 60 unpaid days"],
    [
      "OK",
      "Oklahoma City",
      "Oklahoma",
      "https://oklahoma.gov/oesc/employers/new-hire-reporting.html",
      "contractors report their own employees",
    ],
  ] as const;
  it.each(cases)(
    "keeps %s new-hire guidance tied to its own state deadline and agency",
    (state, city, county, url, condition) => {
      const profile: BusinessProfile = { state, city, county, entityType: "llc", employeeCount: 1 };
      const result = evaluate(profile, { asOf: "2026-12-15" });
      const item = result.items.find((row) => row.title.includes("new hire directory"));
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
}

// state-new-hire-audit-251.test.ts
{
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
}

// state-new-hire-audit-252.test.ts
{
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
}
