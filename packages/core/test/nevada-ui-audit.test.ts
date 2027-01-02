import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localize, localizeText, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const asOf = "2027-01-02";
const nv: BusinessProfile = {
  state: "NV",
  city: "Reno",
  county: "Washoe",
  entityType: "llc",
  isFormed: true,
};
const ca: BusinessProfile = { ...nv, state: "CA", city: "San Francisco", county: "San Francisco" };
const profile = { ...nv, employeeCount: 1 };
const results = (p: BusinessProfile, date = asOf) => evaluate(p, { asOf: date });
const row = (p: BusinessProfile, key: string, date = asOf) =>
  results(p, date).items.find((i) => i.id === `nv.ui-checks:NV:${key}`);
const payroll = (p: BusinessProfile, date = asOf) =>
  results(p, date).items.find((i) => i.id === "state.employer:NV#1");

describe("Nevada UI verified employer compliance", () => {
  it("qualifies registration by actual Nevada wages and statutory exceptions", () => {
    const item = results(profile).items.find((i) => i.id === "state.employer:NV")!;
    expect(item.kind).toBe("prompt");
    expect(item.description).toContain("pay or owe $225 or more");
    expect(item.description).toContain("$1,000 cash-wage threshold");
    expect(item.description).toContain("$20,000 cash wages");
    expect(item.description).toContain("10 workers in 20 different weeks");
    expect(item.description).toContain("not business-wide payroll or headcount alone");
    expect(item.url).toContain("https://www.leg.state.nv.us/NRS/NRS-612.html#NRS612Sec055");
    expect(item.penalty).toBeUndefined();
    expect(localizeText(item.description, es)).toContain("$225 o más");
  });
  it("requires all three UI-specific ABC criteria, even when someone is called a contractor", () => {
    expect(row(nv, "classification")).toBeUndefined();
    const c = row({ ...nv, largestContractorPaymentUsd: 100 }, "classification")!;
    expect(c.kind).toBe("prompt");
    expect(c.description).toContain("contract and fact");
    expect(c.description).toContain("OR outside every place of business");
    expect(c.description).toContain("independently established");
    expect(c.description).toContain("agreement alone is not enough");
    expect(row({ ...ca, largestContractorPaymentUsd: 100 }, "classification")).toBeUndefined();
    expect(row({ ...ca, activities: ["nv-ui-contractor-payer"] }, "classification")).toBeDefined();
  });
  it("keeps the already correct wage base and calendar but fixes report details", () => {
    const q = payroll(profile)!;
    expect(q.description).toContain("$45,400 of each employee's wages (2027)");
    expect(payroll(profile, "2026-12-31")?.description).toContain("$43,700 of each employee's wages (2026)");
    expect(q.description).toContain("Social Security number");
    expect(q.description).toContain("wages above the taxable cap");
    expect(q.description).toContain("tips separately");
    expect(q.description).toContain("12th of each month");
    expect(localizeText(q.description, es)).toContain("día 12 de cada mes");
    const dates = buildCalendar(profile, { from: asOf, to: "2028-01-31" }).events.filter(
      (e) => e.itemId === q.id,
    );
    expect(dates.map((d) => d.date)).toEqual([
      "2027-02-01",
      "2027-04-30",
      "2027-08-02",
      "2027-11-01",
      "2028-01-31",
    ]);
    expect(toICS(dates)).toContain("DTSTART;VALUE=DATE:20270802");
  });
  it("distinguishes DETR electronic report waiver from payment rule and flags conflicting duration", () => {
    const e = row(profile, "e-file")!;
    expect(e.description).toContain("at most one year");
    expect(e.description).toContain("not less than 24 months");
    expect(e.description).toContain("Do not assume the longer period");
    expect(e.description).toContain("30 days before");
    expect(e.url).toContain("https://www.leg.state.nv.us/Register/2018Register/R054-18AP.pdf");
    expect(e.nextDue).toBeUndefined();
    const pay = row({ ...ca, activities: ["nv-ui-reporting-agent"] }, "e-payment")!;
    expect(pay.description).toContain("$10,000 or more");
    expect(pay.description).toContain("combined contributions");
    expect(pay.description).toContain("ACH credit or debit");
    expect(pay.description).toContain("does not waive");
    expect(row(ca, "e-payment")).toBeUndefined();
    expect(row({ ...ca, activities: ["nv-ui-reporting-agent"] }, "cep")).toBeUndefined();
  });
  it("keeps CEP separate from UI rate and federal credit, and dates the new adopted 2027 schedule", () => {
    const c = row(profile, "cep")!;
    expect(c.description).toContain("0.05% on taxable wages");
    expect(c.description).toContain("5.4% or you reimburse benefits");
    expect(c.description).toContain("Do not include CEP on Form 940");
    expect(c.description).toContain("16.35%");
    expect(c.description).toContain("-9.25%");
    expect(c.url).toContain("https://www.leg.state.nv.us/Register/2026Register/R177-26AP.pdf");
    expect(row(profile, "cep", "2026-12-31")?.description).not.toContain("16.35%");
    expect(row(profile, "cep", "2026-12-31")?.url).not.toContain(
      "https://www.leg.state.nv.us/Register/2026Register/R177-26AP.pdf",
    );
    expect(localizeText(c.description, es)).toContain("16.35%");
    expect(payroll(profile)?.cost.rate).toBe(2.95);
  });
  it("reports an explicit active zero-worker account without inventing payroll or closure", () => {
    expect(row(nv, "open-account")).toBeUndefined();
    const p = { ...ca, activities: ["nv-ui-account-open"] };
    const q = row(p, "open-account")!;
    expect(q.kind).toBe("obligation");
    expect(q.nextDue).toBe("2027-02-01");
    expect(q.description).toContain("Four consecutive no-payroll reports");
    expect(q.description).toContain("Immediately notify");
    expect(q.description).toContain("final covered payroll");
    const dates = buildCalendar(p, { from: asOf, to: "2027-12-31" }).events.filter((e) =>
      e.itemId.startsWith("nv.ui-checks:NV"),
    );
    expect(dates.map((e) => e.date)).toEqual(["2027-02-01", "2027-04-30", "2027-08-02", "2027-11-01"]);
    expect(results(p).items.some((i) => i.ruleId === "state.employer" && i.state === "NV")).toBe(false);
    expect(row({ ...profile, activities: ["nv-ui-account-open"] }, "open-account")).toBeUndefined();
  });
  it("separates delinquent report charges from nonwaivable UI payment interest", () => {
    const penalty = payroll(profile)?.penalty;
    expect(penalty?.note).toContain("$5 for a report even one day late");
    expect(penalty?.note).toContain("0.1% of taxable wages");
    expect(penalty?.note).toContain("1% interest per month");
    expect(penalty?.note).toContain("cannot be waived");
    expect(penalty?.note).toContain("does not apply to delinquent CEP");
    expect(payroll(profile)?.url).toContain("https://www.leg.state.nv.us/NRS/NRS-612.html#NRS612Sec620");
  });
  it("checks real multistate wage localization rather than every remote market or residence", () => {
    expect(row(profile, "localization")).toBeUndefined();
    expect(
      row({ ...profile, multistate: [{ state: "CA", salesUsd: 50_000 }] }, "localization"),
    ).toBeUndefined();
    const l = row(
      { ...ca, employeeCount: 1, multistate: [{ state: "NV", employeeCount: 1 }] },
      "localization",
    )!;
    expect(l.description).toContain("incidental or temporary");
    expect(l.description).toContain("base of operations");
    expect(l.description).toContain("direction and control");
    expect(l.description).toContain("residence when applicable");
    expect(l.description).toContain("Do not split one worker’s wages");
  });
  it("covers corrections and refunds, including an inactive account, without guessing a deadline", () => {
    const c = row({ ...ca, activities: ["nv-ui-report-correction"] }, "corrections")!;
    expect(c.description).toContain("within three years from the original due date");
    expect(c.description).toContain("entirely the Division’s fault or mistake");
    expect(c.description).toContain("credits do not expire");
    expect(c.description).toContain("refunds bear no interest");
    expect(c.nextDue).toBeUndefined();
    expect(row(ca, "corrections")).toBeUndefined();
  });
  it("keeps DOR tax-account checks and DETR unemployment roles independent in mixed profiles", () => {
    const dor = { ...ca, activities: ["nv-commerce-tax-filer"] };
    const detr = { ...ca, activities: ["nv-ui-account-open", "nv-ui-reporting-agent"] };
    const combined = { ...ca, activities: [...dor.activities, ...detr.activities] };
    const tax = (p: BusinessProfile) => results(p).items.filter((i) => i.ruleId === "nv.tax-checks");
    const ui = (p: BusinessProfile) => results(p).items.filter((i) => i.ruleId === "nv.ui-checks");
    expect(tax(dor).length).toBeGreaterThan(0);
    expect(ui(detr).length).toBeGreaterThan(0);
    expect(ui(dor)).toEqual([]);
    expect(tax(detr)).toEqual([]);
    expect(tax(combined)).toEqual(tax(dor));
    expect(ui(combined)).toEqual(ui(detr));
    const events = buildCalendar(combined, { from: asOf, to: "2027-12-31" }).events;
    expect(events.filter((e) => e.itemId.startsWith("nv.tax-checks:")).map((e) => e.date)).toEqual([
      "2027-08-16",
    ]);
    expect(events.filter((e) => e.itemId.startsWith("nv.ui-checks:")).map((e) => e.date)).toEqual([
      "2027-02-01",
      "2027-04-30",
      "2027-08-02",
      "2027-11-01",
    ]);
  });
  it("translates every distinct scoped check, with only explicit account dates", () => {
    const p = { ...ca, activities: ["nv-ui-account-open", "nv-ui-multistate-workers"] };
    const en = results(p);
    const translated = localize(en, es);
    const rows = en.items.filter((i) => i.ruleId === "nv.ui-checks");
    expect(rows).toHaveLength(7);
    for (const r of rows) {
      const s = translated.items.find((i) => i.id === r.id)!;
      expect(s.title).not.toEqual(r.title);
      expect(s.description).not.toEqual(r.description);
      expect(s.reason).not.toEqual(r.reason);
      expect(s.url).toEqual(r.url);
      expect(r.state).toEqual("NV");
      expect(r.nextDue).toBe(r.id.endsWith(":open-account") ? "2027-02-01" : undefined);
    }
  });
});
