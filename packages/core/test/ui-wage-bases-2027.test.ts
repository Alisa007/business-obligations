import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const cases = [
  {
    state: "IA",
    before: 20400,
    base: 21100,
    id: "state.employer:IA#2",
    source:
      "https://workforce.iowa.gov/announcement/2026-06-30/iowans-unemployment-benefits-increase-starting-july-5",
    newRate: null,
    range: null,
  },
  {
    state: "IL",
    before: 14250,
    base: 14592,
    id: "state.employer:IL#2",
    source:
      "https://ides.illinois.gov/content/dam/soi/en/web/ides/ides_forms_and_publications/ui-tax-rates-2027.pdf",
    newRate: 3.75,
    range: [0.75, 8.15],
  },
  {
    state: "NC",
    before: 34200,
    base: 35600,
    id: "state.employer:NC#2",
    source: "https://www.des.nc.gov/employers/tax-rate-information",
    newRate: 1,
    range: [0.06, 5.76],
  },
  {
    state: "NJ",
    before: 44800,
    base: 46400,
    id: "state.employer:NJ#2",
    source: "https://nj.gov/labor/ea/employer-services/rate-info/",
    newRate: null,
    range: null,
  },
  {
    state: "NV",
    before: 43700,
    base: 45400,
    id: "state.employer:NV#1",
    source: "https://detr.nv.gov/Page/UI_Information_for_Employers",
    newRate: 2.95,
    range: [0.25, 5.4],
  },
  {
    state: "OK",
    before: 25000,
    base: 24400,
    id: "state.employer:OK#2",
    source: "https://oklahoma.gov/content/dam/ok/en/oesc/images/misc/Employer-Improtant-Numbers-2027.pdf",
    newRate: 1.5,
    range: [0.1, 5.5],
  },
  {
    state: "OR",
    before: 56700,
    base: 58600,
    id: "state.employer:OR#2",
    source: "https://www.oregon.gov/employ/businesses/pages/current-tax-rate.aspx",
    newRate: 2.1,
    range: [0.7, 5.4],
  },
  {
    state: "UT",
    before: 50700,
    base: 52700,
    id: "state.employer:UT#2",
    source: "https://jobs.utah.gov/UI/Employer/Public/Questions/TaxRates.aspx",
    newRate: null,
    range: null,
  },
  {
    state: "WA",
    before: 78200,
    base: 82000,
    id: "state.employer:WA#1",
    source:
      "https://esd.wa.gov/about-us/news-release/2026/new-average-annual-wage-estimates-adjust-unemployment-insurance-and-paid-leave-benefits",
    newRate: null,
    range: null,
  },
  {
    state: "WY",
    before: 33800,
    base: 34900,
    id: "state.employer:WY#1",
    source: "https://dws.wyo.gov/dws-division/unemployment-insurance/wyui/unemployment-taxable-wage-base/",
    newRate: null,
    range: null,
  },
] as const;

const wageBase = (amount: number) => `$${amount.toLocaleString("en-US")}`;
const profile = (state: BusinessProfile["state"]): BusinessProfile => ({
  state,
  city: "Sampletown",
  county: "Sample",
  entityType: "llc",
  isFormed: true,
  employeeCount: 5,
});

it.each(cases)("applies the $state UI update only from its effective date", (entry) => {
  const p = profile(entry.state);
  const before = evaluate(p, { asOf: "2026-12-31" });
  const after = evaluate(p, { asOf: "2027-01-01" });
  const prior = before.items.find((x) => x.id === entry.id);
  const item = after.items.find((x) => x.id === entry.id);
  const changeId = `${entry.state.toLowerCase()}-ui-wage-base-2027`;
  expect(prior?.description).toContain(`${wageBase(entry.before)} of each employee's wages (2026)`);
  expect(item?.description).toContain(`${wageBase(entry.base)} of each employee's wages (2027)`);
  expect(item?.nextDue).toBe(prior?.nextDue);
  expect(item?.formId).toBe(prior?.formId);
  expect(item?.url).toContain(entry.source);
  expect(item?.provenance).toMatchObject({
    checkedOn: "2026-12-15",
    sources: expect.arrayContaining([entry.source]),
  });
  expect(item?.provenance.sources.some((url) => url.includes("January2026.pdf"))).toBe(false);
  const notice = prior?.upcomingChanges?.find((x) => x.id === changeId);
  expect(notice).toMatchObject({ effective: "2027-01-01", source: entry.source });
  expect(localizeText(notice!.summary, es)).toContain("límite salarial");
  expect(after.recentChanges).toEqual(expect.arrayContaining([expect.objectContaining({ id: changeId })]));
  expect(item?.upcomingChanges?.some((x) => x.id === changeId) ?? false).toBe(false);
  expect(
    before.items
      .filter((x) => x.id !== entry.id)
      .some((x) => x.upcomingChanges?.some((c) => c.id === changeId)),
  ).toBe(false);
  const spanish = localizeText(item!.description, es);
  expect(spanish).toContain(wageBase(entry.base));
  expect(spanish).not.toContain("Quarterly wage report");
  if (entry.newRate === null) {
    expect(item?.cost.basis).toBe("unknown");
    expect(item?.description).toContain("use the contribution rate assigned to your employer account");
    expect(item?.description).not.toContain("new employers pay");
    expect(spanish).toContain("tasa de contribución asignada");
  } else {
    expect(item?.cost).toMatchObject({
      basis: "percent",
      rate: entry.newRate,
      base: entry.base,
      estimate: true,
    });
    expect(item?.description).toContain(
      `experience-rated rates range from ${String(entry.range[0])}% to ${String(entry.range[1])}%`,
    );
  }
  const events = buildCalendar(p, { from: "2026-12-31", to: "2027-04-30" }).events.filter(
    (x) => x.itemId === entry.id,
  );
  expect(events.map((x) => x.date)).toEqual([prior?.nextDue, "2027-04-30"]);
  const ics = toICS(events);
  expect(ics).not.toContain("DTSTART;VALUE=DATE:20270101");
  expect(ics).toContain("DTSTART;VALUE=DATE:20270430");
});

it("leaves a never-employer and an unrelated state's rate unchanged", () => {
  const noPeople = evaluate({ ...profile("OR"), employeeCount: 0 }, { asOf: "2027-01-01" });
  expect(noPeople.recentChanges.some((x) => x.id === "or-ui-wage-base-2027")).toBe(false);
  const unrelated = evaluate(profile("AZ"), { asOf: "2027-01-01" });
  const row = unrelated.items.find((x) => x.id === "state.employer:AZ#2");
  expect(row?.description).toContain("$8,000 of each employee's wages (2026)");
});
