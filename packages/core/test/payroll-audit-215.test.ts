import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, toICS, type BusinessProfile } from "../src";
import { dueToRRule, parseRRule } from "../src/rrule";

const ca: BusinessProfile = {
  state: "CA",
  county: "Alameda",
  city: "Oakland",
  entityType: "llc",
  isFormed: true,
  employeeCount: 3,
  californiaPayrollRegistered: true,
};
const nv: BusinessProfile = {
  state: "NV",
  county: "Washoe",
  city: "Reno",
  entityType: "llc",
  employeeCount: 3,
};
const get = (p: BusinessProfile, title: RegExp) =>
  evaluate(p, { asOf: "2026-12-14" }).items.find((x) => title.test(x.title));

describe("payroll audit 215", () => {
  it("uses February 1 for California and federal Q4 2026 deadlines in the calendar and ICS", () => {
    const events = buildCalendar(ca, { from: "2027-01-31", to: "2027-02-01" }).events.filter((x) =>
      /Form 94[01]|Forms W-2|wage reports/.test(x.title),
    );
    expect(events).toHaveLength(4);
    expect(events.every((e) => e.date === "2027-02-01")).toBe(true);
    expect(toICS(events)).not.toContain("DTSTART;VALUE=DATE:20270131");
    expect(toICS(events)).toContain("DTSTART;VALUE=DATE:20270201");
    const hi: BusinessProfile = { ...nv, state: "HI", county: "Honolulu", city: "Honolulu" };
    expect(get(hi, /wage reports/)?.nextDue).toBe("2027-01-31");
  });

  it("preserves the opt-in adjustment through parsing and excludes unsupported ICS recurrence", () => {
    const parsed = parseRRule("FREQ=YEARLY;BYMONTH=1,4,7,10;BYMONTHDAY=-1;X-WEEKEND=NEXT-MONDAY");
    expect(parsed.due).toMatchObject({ type: "multi", weekendRollForward: true });
    expect(dueToRRule(parsed.due, parsed.frequency)).toBeUndefined();
    const fall = buildCalendar(ca, { from: "2027-10-31", to: "2027-11-01" }).events;
    expect(fall.find((x) => x.title.includes("wage reports"))?.date).toBe("2027-11-01");
  });

  it("separates FUTA coverage, surcharge and deposits without assigning a deposit date", () => {
    expect(get(ca, /Form 940/)?.description).toContain("$1,500");
    expect(get(ca, /Form 940/)?.description).toContain("20 different weeks");
    expect(get(ca, /Form 940/)?.description).toContain("1.5 percentage-point");
    expect(get(nv, /Form 940/)?.description).not.toContain("1.5 percentage-point");
    const deposit = get(ca, /unemployment tax deposits/);
    expect(deposit).toMatchObject({
      kind: "prompt",
      provenance: { checkedOn: "2026-12-14", sources: ["https://www.irs.gov/instructions/i940"] },
    });
    expect(deposit?.description).toContain("exceeds $500");
    expect(deposit?.nextDue).toBeUndefined();
  });

  it("does not apply the $100,000 next-day trigger to lookback liability", () => {
    const item = get({ ...ca, priorYearPayrollTaxLiability: 100_001 }, /Deposit federal payroll/);
    expect(item?.deadline).toContain("Semiweekly");
    expect(item?.description).toContain("current deposit period");
  });

  it("distinguishes funded ETT from employee SDI and gives no estimated remittance date", () => {
    expect(get(ca, /wage reports/)?.description).toContain("Employment Training Tax");
    const sdi = get(ca, /State Disability Insurance/);
    expect(sdi?.description).toContain("1.4% in 2027");
    expect(sdi?.description).toContain("no taxable wage cap");
    expect(sdi?.nextDue).toBeUndefined();
  });

  it("describes the no-business short-year exception without suppressing filings", () => {
    const llc = get({ ...ca, formationDate: "2026-12-20" }, /Form 568/);
    expect(llc?.description).toContain("15 days or less with no business conducted in California");
    expect(llc?.nextDue).toBeUndefined();
  });

  it("prompts only on potential California nonresident withholding and does not invent a date", () => {
    const title = /withholding on covered California payments/;
    expect(get({ ...ca, largestContractorPaymentUsd: 1500 }, title)).toBeUndefined();
    expect(get({ ...nv, largestContractorPaymentUsd: 1501 }, title)).toBeUndefined();
    const item = get({ ...ca, largestContractorPaymentUsd: 1501 }, title);
    expect(item).toMatchObject({ kind: "prompt" });
    expect(item?.description).toContain("Verify residency");
    expect(item?.provenance?.checkedOn).toBe("2026-12-14");
    expect(item?.nextDue).toBeUndefined();
  });
});
