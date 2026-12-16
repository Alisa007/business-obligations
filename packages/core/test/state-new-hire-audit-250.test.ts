import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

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
