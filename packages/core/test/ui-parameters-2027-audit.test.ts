import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const profile = (state: string): BusinessProfile => ({
  state,
  city: "Sampletown",
  county: "Sample",
  entityType: "llc",
  isFormed: true,
  employeeCount: 5,
});

function report(state: string, asOf: string) {
  return evaluate(profile(state), { asOf }).items.find((i) =>
    i.title.startsWith("File wage reports and pay unemployment insurance"),
  )!;
}

it.each([
  ["AK", "54,200", "56,900", "labor.alaska.gov/estax/faq/w1.htm", null],
  ["CT", "27,000", "27,900", "portal.ct.gov/dol/", 1.9],
  ["KY", "12,000", "12,000", "https://ui.ky.gov/", null],
  ["MI", "9,500", "9,500", "michigan.gov/leo/", null],
  ["MN", "44,000", "46,000", "uimn.org/employers/", null],
  ["NE", "24,000", "9,000", "dol.nebraska.gov/UITax/", null],
  ["NY", "17,600", "18,600", "dol.ny.gov/bizserve/", null],
  ["SC", "14,000", "14,000", "dew.sc.gov/employers/tax-rate-information", 1.06],
  ["VT", "15,400", "16,100", "labor.vermont.gov/unemployment-insurance/", null],
  ["WI", "14,000", "14,000", "dwd.wisconsin.gov/ui/employer/taxrates", null],
] as const)(
  "uses the sourced 2027 %s parameters only from their effective date",
  (state, oldBase, newBase, source, rate) => {
    const before = report(state, "2026-12-31");
    const after = report(state, "2027-01-01");
    expect(before.description).toContain(`$${oldBase} of each employee's wages (2026)`);
    expect(after.description).toContain(`$${newBase} of each employee's wages (2027)`);
    const url = after.provenance.sources.find((u) => u === after.url.at(-1));
    expect(url).toContain(source);
    expect(after.provenance).toMatchObject({
      checkedOn: "2026-12-17",
      sources: expect.arrayContaining([url]),
    });
    expect(after.nextDue).toBe(before.nextDue);
    expect(after.formId).toBe(before.formId);
    if (rate === null) {
      expect(after.cost.basis).toBe("unknown");
      expect(after.description).toContain("use the contribution rate assigned");
    } else {
      expect(after.cost).toMatchObject({ basis: "percent", rate });
      expect(after.description).toContain(state === "CT" ? "1.1% to 10.5%" : "0.06% to 5.46%");
    }
    const changeId = `${state.toLowerCase()}-ui-parameters-2027`;
    const notice = before.upcomingChanges?.find((x) => x.id === changeId);
    expect(notice?.source).toEqual(url);
    expect(localizeText(notice!.summary, es)).not.toEqual(notice!.summary);
    expect(localizeText(after.description, es)).not.toContain("Quarterly wage report");
    expect(after.upcomingChanges?.some((x) => x.id === changeId) ?? false).toBe(false);
    const events = buildCalendar(profile(state), { from: "2026-12-31", to: "2027-04-30" }).events.filter(
      (e) => e.itemId === after.id,
    );
    expect(events.map((e) => e.date)).toContain(after.nextDue);
    expect(events.map((e) => e.date)).not.toContain("2027-01-01");
  },
);

it("distinguishes fund allocations, conditional bases, and state new-employer rates", () => {
  const asOf = "2027-01-01";
  expect(report("AK", asOf).description).toContain("Employees also contribute 0.50%");
  expect(report("KY", asOf).description).toContain("offset by a contribution-rate reduction");
  expect(report("KY", "2026-12-31").description).not.toContain("SCUF");
  expect(report("MI", asOf).description).toContain("reduced $9,000 wage base");
  expect(report("MN", asOf).description).toContain("14% additional assessment");
  expect(report("NE", asOf).description).toContain("$24,000 wage base for Category 20");
  expect(report("WI", asOf).description).toContain("3.05% below $500,000 in payroll and 3.25% otherwise");
});
