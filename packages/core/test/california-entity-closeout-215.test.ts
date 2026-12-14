import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";

import { es } from "../src/locales/es";

const ca: BusinessProfile = {
  state: "CA",
  county: "Alameda",
  city: "Oakland",
  entityType: "llc",
  isFormed: true,
};
const get = (p: BusinessProfile, title: RegExp) =>
  evaluate(p, { asOf: "2026-12-14" }).items.find((x) => title.test(x.title));

describe("California entity and account guidance", () => {
  it("explains separate potential exemptions and fees without inferring a deployment", () => {
    expect(get(ca, /Pay California annual entity tax/)?.description).toMatch(/sole owner deployed/);
    const feeProfile = { ...ca, californiaLlcTotalIncomeUsd: 300_000 };
    expect(get(feeProfile, /Pay California LLC fee/)?.description).toMatch(/original Form 568/);
    expect(buildCalendar(feeProfile, { from: "2027-06-01", to: "2027-06-30" }).events).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ title: expect.stringMatching(/Form 3536/), date: "2027-06-15" }),
      ]),
    );
    expect(get({ ...ca, californiaLlcTotalIncomeUsd: 249_999 }, /Form 3536/)).toBeUndefined();
    expect(
      get({ ...ca, formationState: "NV", californiaDoingBusiness: true }, /annual entity tax/)?.description,
    ).toMatch(/out-of-state LLC.*normal installment/);
  });

  it("omits false historical estimates but preserves later normal estimates for a short first year", () => {
    const profile = { ...ca, firstTaxYearStartDate: "2026-08-12", californiaLlcTotalIncomeUsd: 300_000 };
    const item = get(profile, /Pay California LLC fee/)!;
    expect(item.deadline).toMatch(/original Form 568/);
    expect(item.nextDue).toBe("2027-06-15");
    const { events } = buildCalendar(profile, { from: "2026-06-01", to: "2028-06-30" });
    const fee = events.filter((x) => x.itemId === item.id);
    expect(fee.map((x) => x.date)).toEqual(["2027-06-15", "2028-06-15"]);
    expect(toICS(fee)).not.toContain("20260615");
    expect(
      localize(evaluate(profile, { asOf: "2026-12-14" }), es).items.find((x) => x.id === item.id)?.deadline,
    ).toContain("Primer ejercicio corto");
  });

  it("does not calendar a late foreign LLC's original installment as if it were registered on time", () => {
    const profile = {
      ...ca,
      formationState: "NV",
      formationDate: "2024-02-08",
      californiaRegistrationDate: "2026-09-12",
    };
    const item = get(profile, /annual entity tax/)!;
    expect(item.deadline).toContain("confirm the payment date");
    const { events } = buildCalendar(profile, { from: "2026-01-01", to: "2027-12-31" });
    expect(events.filter((e) => e.itemId === item.id).map((e) => e.date)).toEqual(["2027-04-15"]);
    const timely = { ...profile, californiaRegistrationDate: "2026-02-12" };
    expect(
      buildCalendar(timely, { from: "2026-01-01", to: "2026-12-31" })
        .events.filter((e) => e.itemId === item.id)
        .map((e) => e.date),
    ).toEqual(["2026-04-15"]);
  });

  it("separates DE 9 and DE 9C from coverage, including open no-payroll accounts", () => {
    const registered = { ...ca, employeeCount: 0, californiaPayrollRegistered: true };
    const quarterly = get(registered, /File wage reports/);
    expect(quarterly?.description).toMatch(/DE 9 and DE 9C.*without payroll.*DE 1245W/);
    const comp = get({ ...registered, employeeCount: 1 }, /Carry workers' compensation/);
    expect(comp?.url).toContain("https://www.dir.ca.gov/dwc/faqs.html");
    expect(
      get(
        { ...ca, state: "NV", county: "Washoe", city: "Reno", employeeCount: 1 },
        /Carry workers' compensation/,
      )?.url,
    ).not.toContain("https://www.dir.ca.gov/dwc/faqs.html");
  });

  it("describes the short form without assuming eligibility and routes final payroll to EDD", () => {
    const closing = { ...ca, dissolutionDate: "2026-12-20", californiaPayrollRegistered: true };
    expect(get(closing, /^File certificate or articles/)?.description).toMatch(/LLC-4\/8.*12 months/);
    expect(get(closing, /Close California state tax accounts/)?.description).toMatch(
      /EDD.*DE 9 and DE 9C.*10 days/,
    );
    expect(
      get({ ...closing, californiaPayrollRegistered: false }, /Close California state tax accounts/)
        ?.description,
    ).not.toContain("10 days");
  });

  it("does not extend California seller-permit rules to Nevada or marketplace-only sellers", () => {
    const seller = { ...ca, sellsTaxableGoods: true, californiaMarketplaceOnly: false };
    expect(get(seller, /Seller's permit \(California\)/)?.description).toMatch(
      /each California site.*clearance.*does not transfer/,
    );
    expect(
      get({ ...seller, californiaMarketplaceOnly: true }, /Seller's permit \(California\)/),
    ).toBeUndefined();
    expect(
      get({ ...seller, state: "NV", county: "Washoe", city: "Reno" }, /permit \(Nevada\)/)?.description,
    ).not.toContain("CDTFA");
  });
});
