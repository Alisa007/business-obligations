import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, toICS } from "../src";
import type { BusinessProfile } from "../src";

const ca: BusinessProfile = { entityType: "llc", state: "CA", city: "Santa Monica", county: "Los Angeles" };
const nv: BusinessProfile = { entityType: "llc", state: "NV", city: "Reno", county: "Washoe" };
const items = (p: BusinessProfile, asOf = "2026-12-09") => evaluate(p, { asOf }).items;

describe("California data audit", () => {
  it("does not assume Sun City addresses are unincorporated or determine city limits by postal name", () => {
    const result = items({ ...ca, city: "Sun City", county: "Riverside" });
    const license = result.find((item) => item.title === "Renew a Menifee business license");
    expect(license?.authority).toBe("City of Menifee Finance Department");
    expect(license?.description).toContain("rather than relying on the postal name");
    expect(result.some((item) => item.title.includes("unincorporated Sun City"))).toBe(false);
  });

  it("separates Santa Monica's July 1 due date from August 31 grace", () => {
    const { events } = buildCalendar(ca, { from: "2027-06-01", to: "2027-09-01" });
    const license = events.filter((event) =>
      event.title.includes("applicable local licenses and permits in Santa Monica"),
    );
    expect(license.map((event) => event.date)).toEqual(["2027-07-01"]);
    expect(toICS(license)).toContain("DTSTART;VALUE=DATE:20270701");
    expect(license[0]?.deadline).toContain("August 31");
  });

  it("explains the SB 122 first-taxable-year window without assuming qualification or repeating the reduced amount", () => {
    for (const year of [2027, 2028, 2029]) {
      const tax = items(
        { ...ca, firstTaxYearStartDate: `${String(year)}-01-01` },
        `${String(year)}-01-02`,
      ).find((item) => item.ruleId === "state.ca-franchise-tax");
      expect(tax?.cost.note).toContain("$400 if the new entity qualifies");
      expect(tax?.cost.note).toContain("then $800");
    }
    for (const year of [2026, 2030]) {
      const tax = items({ ...ca, firstTaxYearStartDate: `${String(year)}-01-01` }).find(
        (item) => item.ruleId === "state.ca-franchise-tax",
      );
      expect(tax?.cost.note).toContain("outside the SB 122");
    }
    const corporateTax = items({
      ...ca,
      llcTaxClassification: "s_corp",
      firstTaxYearStartDate: "2027-01-01",
    }).find((item) => item.ruleId === "state.ca-franchise-tax");
    expect(corporateTax?.description).not.toContain("$400");
  });

  it("uses California total income for the LLC fee, not worldwide revenue", () => {
    const fee = (profile: BusinessProfile) => items(profile).find((item) => item.title.includes("Form 3536"));
    expect(fee({ ...ca, annualRevenue: 1_000_000 })?.kind).toBe("prompt");
    expect(fee({ ...ca, annualRevenue: 1_000_000, californiaLlcTotalIncomeUsd: 249_999 })).toBeUndefined();
    for (const [income, amount] of [
      [250_000, 900],
      [500_000, 2500],
      [1_000_000, 6000],
      [5_000_000, 11_790],
    ] as const) {
      expect(fee({ ...ca, californiaLlcTotalIncomeUsd: income })?.cost.amount).toBe(amount);
    }
  });

  it("captures California formation, registration and explicit FTB nexus without physical operations", () => {
    const tax = (p: BusinessProfile) =>
      items(p).filter(
        (item) =>
          item.state === "CA" &&
          item.kind !== "prompt" &&
          ["state.entity-tax", "state.ca-franchise-tax"].includes(item.ruleId),
      );
    expect(tax(nv)).toHaveLength(0);
    expect(tax({ ...nv, formationState: "CA" })).toHaveLength(2);
    expect(tax({ ...nv, californiaRegistrationDate: "2026-10-01" })).toHaveLength(2);
    expect(tax({ ...nv, californiaDoingBusiness: true })).toHaveLength(2);
  });

  it("keeps covered marketplace-only sales separate from direct sales or incomplete information", () => {
    const sales = (p: BusinessProfile) =>
      items(p).filter((item) => item.ruleId === "state.sales-tax" && item.state === "CA");
    expect(sales({ ...ca, sellsTaxableGoods: true, californiaMarketplaceOnly: true })).toHaveLength(0);
    expect(sales({ ...ca, sellsTaxableGoods: true })).toMatchObject([{ kind: "prompt" }]);
    expect(sales({ ...ca, sellsTaxableGoods: true, californiaMarketplaceOnly: false })).toHaveLength(2);
  });

  it("uses a strict threshold only for California remote-sales nexus and preserves physical nexus", () => {
    const remote = (salesUsd: number, hasProperty = false) =>
      items({
        ...nv,
        sellsTaxableGoods: true,
        californiaMarketplaceOnly: false,
        multistate: [{ state: "CA", salesUsd, hasProperty }],
      }).filter((item) => item.ruleId === "state.sales-tax" && item.state === "CA");
    expect(remote(500_000)).toHaveLength(0);
    expect(remote(500_001)).toHaveLength(2);
    expect(remote(1, true)).toHaveLength(2);
  });

  it("dates California EDD registration 15 days after crossing the quarterly wage threshold", () => {
    const caEmployer = { ...ca, employeeCount: 1 };
    const match = (p: BusinessProfile) =>
      items(p).find((item) => item.title.includes("employer payroll tax"));
    expect(match(caEmployer)?.kind).toBe("prompt");
    expect(match({ ...caEmployer, californiaQuarterlyWagesUsd: 100 })).toBeUndefined();
    expect(match({ ...caEmployer, californiaQuarterlyWagesUsd: 101 })?.frequency).toBe("once");
    expect(match({ ...caEmployer, californiaPayrollThresholdDate: "2026-12-08" })?.nextDue).toBe(
      "2026-12-23",
    );
    expect(
      items({ ...caEmployer, californiaQuarterlyWagesUsd: 100 }).some((item) =>
        item.title.includes("Report new hires"),
      ),
    ).toBe(true);
    expect(
      items({ ...ca, californiaPayrollRegistered: true, californiaQuarterlyWagesUsd: 0 }).some((item) =>
        item.title.startsWith("File wage reports"),
      ),
    ).toBe(true);
  });

  it("keeps CalSavers qualification conditional and points plan sponsors to exemption certification", () => {
    const program = items({ ...ca, employeeCount: 3, hasQualifiedRetirementPlan: true }).find((item) =>
      item.title.includes("CalSavers"),
    );
    expect(program?.kind).toBe("prompt");
    expect(program?.description).toContain("prior-year California EDD");
    expect(program?.description).not.toContain("December 31, 2026");
    expect(program?.description).toContain("certify their exemption");
    expect(program?.penalty?.note).toContain("after service of notice");
  });

  it("puts the first CA Statement on the calendar 90 days after CA formation or registration", () => {
    const initial = (p: BusinessProfile) =>
      items(p).find((item) => item.ruleId === "state.ca-initial-statement");
    expect(initial({ ...ca, formationDate: "2026-12-01" })?.nextDue).toBe("2027-03-01");
    expect(initial({ ...ca, entityType: "c_corp", formationDate: "2026-12-01" })?.nextDue).toBe("2027-03-01");
    expect(initial({ ...ca, entityType: "lp", formationDate: "2026-12-01" })).toBeUndefined();
    expect(initial({ ...ca, formationState: "NV", formationDate: "2022-04-01" })?.nextDue).toBeUndefined();
    const foreign = {
      ...ca,
      formationState: "NV",
      formationDate: "2022-04-01",
      californiaRegistrationDate: "2026-12-01",
    };
    const { events } = buildCalendar(foreign, { from: "2026-12-09", to: "2027-03-03" });
    expect(events.find((event) => event.itemId.startsWith("state.ca-initial-statement"))?.date).toBe(
      "2027-03-01",
    );
  });
});
