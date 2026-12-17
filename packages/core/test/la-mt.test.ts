import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";

const la: BusinessProfile = {
  entityType: "llc",
  state: "LA",
  city: "Kenner",
  county: "Jefferson Parish",
  zip: "70062",
};
const mt: BusinessProfile = { entityType: "llc", state: "MT", city: "Billings", county: "Yellowstone" };
const of = (p: BusinessProfile) => evaluate(p, { asOf: "2026-12-09" }).items;

describe("Louisiana filing and employer corrections", () => {
  it("uses receipt-based LAT 5 deadlines, including Jefferson's unique 45-day rule", () => {
    const report = (p: BusinessProfile) => of(p).find((i) => i.formId === "LAT 5");
    expect(report(la)?.deadline).toBe("Within 45 days after receipt");
    expect(report(la)?.url).toContain("https://www.jpassessor.com/Parcel/Search?ParcelType=14");
    expect(report(la)?.description).toContain("April 1 alternative does not apply");
    const other = { ...la, city: "Shreveport", county: "Caddo Parish", zip: "71101" };
    expect(report(other)?.deadline).toBe("April 1 or 45 days after receipt, whichever is later");
    for (const profile of [la, other]) {
      expect(report(profile)?.nextDue).toBeUndefined();
      expect(
        buildCalendar(profile, { from: "2027-01-01", to: "2027-12-31" }).events.some((e) =>
          e.title.includes("business personal property return"),
        ),
      ).toBe(false);
    }
  });

  it("uses the strict Louisiana remote threshold and does not issue separate parish registration", () => {
    const titles = (salesUsd: number) =>
      of({ ...mt, multistate: [{ state: "LA", salesUsd }] }).filter(
        (i) => i.ruleId === "state.sales-tax" && i.state === "LA",
      );
    expect(titles(100_000)).toEqual([]);
    expect(titles(100_001).map((i) => i.title)).toEqual([
      "Register with the Louisiana Remote Sellers Commission",
      "File combined Louisiana remote sales and use tax returns",
    ]);
    expect(titles(100_001).every((i) => i.authority.includes("Commission for Remote Sellers"))).toBe(true);
    expect(titles(100_001).some((i) => i.jurisdiction === "county")).toBe(false);
  });

  it("keeps LaTAP for physical sellers and reports only the actual nominal 20th deadline", () => {
    const sale = { ...la, sellsTaxableGoods: true };
    const items = of(sale).filter((i) => i.ruleId === "state.sales-tax");
    expect(items.some((i) => i.title.includes("LaTAP"))).toBe(true);
    expect(items.some((i) => i.title.includes("parish sales tax collectors"))).toBe(true);
    const payment = items.find((i) => i.category === "payment");
    expect(payment?.deadline).toBe(
      "20th of the following month after the assigned monthly or quarterly period",
    );
    expect(payment?.description).toContain("5%");
    expect(payment?.nextDue).toBeUndefined();
    expect(
      of({ ...mt, sellsTaxableGoods: true, multistate: [{ state: "LA", employeeCount: 1 }] }).some(
        (i) => i.state === "LA" && i.title.includes("LaTAP"),
      ),
    ).toBe(true);
  });

  it("separates L-1 quarterly payroll reporting from the L-3 annual reconciliation", () => {
    const profile = { ...la, employeeCount: 1 };
    expect(of(profile).find((i) => i.formId === "L-1")).toMatchObject({
      frequency: "ongoing",
      deadline: "Each assigned quarter; use the schedule for your payment frequency",
    });
    const l3 = of(profile).find((i) => i.formId === "L-3");
    expect(l3).toMatchObject({ frequency: "annual" });
    expect(l3?.description).toContain("30 days of the final wage payment");
    expect(of(la).some((i) => i.formId === "L-1" || i.formId === "L-3")).toBe(false);
  });

  it("emits Form 77 as an event, without treating all separations as in scope", () => {
    const item = of({ ...la, employeeCount: 1 }).find((i) => i.formId === "77");
    expect(item?.frequency).toBe("per_event");
    expect(item?.deadline).toBe("Within 10 calendar days of a potentially disqualifying separation");
    expect(of(la).some((i) => i.formId === "77")).toBe(false);
  });

  it("checks contractor reporting even without employees, separately from federal filing", () => {
    const nec = of({ ...la, largestContractorPaymentUsd: 2500 }).filter((i) => i.formId === "1099-NEC");
    expect(nec.some((i) => i.jurisdiction === "federal")).toBe(true);
    const local = nec.find((i) => i.jurisdiction === "state");
    expect(local?.kind).toBe("prompt");
    expect(local?.deadline).toContain("February 28");
    expect(local?.description).toContain("Combined Federal/State");
    expect(of(la).some((i) => i.formId === "1099-NEC")).toBe(false);
  });

  it("does not represent Louisiana E-Verify as mandatory for every private employer", () => {
    const item = of({ ...la, employeeCount: 1 }).find(
      (i) => i.title === "Verify work authorization for Louisiana hires",
    );
    expect(item?.description).toContain("E-Verify or retaining copies");
    expect(item?.description).toContain("covered public works must use E-Verify");
    expect(item?.description).toContain("federal I-9");
    expect(of(la).some((i) => i.title.startsWith("Verify work authorization for Louisiana hires"))).toBe(
      false,
    );
  });
});

describe("Montana reporting and worker scope", () => {
  it("sets May 1 for life insurance, without a duplicate November 1 obligation", () => {
    const found = (profile: BusinessProfile) =>
      of(profile).filter((i) => i.title.includes("unclaimed property"));
    expect(found({ ...mt, naics: "524113" }).map((i) => i.nextDue)).toEqual(["2027-05-01"]);
    expect(found({ ...mt, activities: ["life_insurance"] }).map((i) => i.nextDue)).toEqual(["2027-05-01"]);
    expect(found({ ...mt, naics: "524114" }).map((i) => i.nextDue)).toEqual(["2027-11-01"]);
  });

  it("shows both effective Montana minimum wages and no tip credit for in-state employers", () => {
    const title = "Apply the Montana minimum wage";
    const item = of({ ...mt, employeeCount: 1 }).find((i) => i.title === title);
    expect(item?.description).toContain("$10.85 per hour in 2026 and $11.20 starting January 1, 2027");
    expect(item?.description).toContain("does not allow a tip");
    expect(of(mt).some((i) => i.title === title)).toBe(false);
  });

  it("uses a conditional Montana certificate/worker coverage check only for relevant profiles", () => {
    const title = "Check Montana independent contractor workers’ compensation or exemption";
    expect(of({ ...mt, largestContractorPaymentUsd: 1 }).find((i) => i.title === title)?.kind).toBe("prompt");
    expect(of({ ...mt, industry: "construction" }).find((i) => i.title === title)?.description).toContain(
      "own fixed place of business",
    );
    expect(of(mt).some((i) => i.title === title)).toBe(false);
  });
});
