import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, toICS, validateProfile, type BusinessProfile } from "../src";

const ca: BusinessProfile = { entityType: "llc", state: "CA", county: "Alameda", city: "Oakland" };
const nv: BusinessProfile = { entityType: "llc", state: "NV", county: "Washoe", city: "Reno" };
const asOf = "2026-12-09";
const items = (p: BusinessProfile) => evaluate(p, { asOf }).items;
const get = (p: BusinessProfile, title: string) => items(p).find((i) => i.title.includes(title));

describe("California employer and reporting audit", () => {
  it("separates property notice and remittance deadlines for general and life-insurance holders", () => {
    const guidance = get(ca, "Check whether you must report unclaimed property");
    expect(guidance?.kind).toBe("prompt");
    expect(guidance?.nextDue).toBeUndefined();
    expect(get({ ...ca, californiaUnclaimedPropertySchedule: "none" }, "unclaimed property")).toBeUndefined();
    for (const [californiaUnclaimedPropertySchedule, dates] of [
      ["general", ["2027-06-15", "2027-10-31"]],
      ["life_insurance", ["2027-04-30", "2027-12-15"]],
    ] as const) {
      const { events } = buildCalendar(
        { ...nv, californiaUnclaimedPropertySchedule },
        { from: "2027-01-01", to: "2027-12-31" },
      );
      const caReports = events.filter(
        (event) => event.state === "CA" && event.title.includes("unclaimed property"),
      );
      expect(caReports.map(({ date }) => date)).toEqual(dates);
      for (const date of dates) {
        expect(toICS(caReports)).toContain(`DTSTART;VALUE=DATE:${date.replaceAll("-", "")}`);
      }
    }
  });

  it("uses the same-party contract total, not annual payments, for the California written contract", () => {
    expect(
      get({ ...ca, largestContractorPaymentUsd: 800 }, "Check whether the California freelance")?.kind,
    ).toBe("prompt");
    expect(
      get({ ...ca, largestContractorPaymentUsd: 800, californiaFreelanceContractTotalUsd: 249 }, "freelance"),
    ).toBeUndefined();
    const contract = get(
      { ...ca, californiaFreelanceContractTotalUsd: 250 },
      "Put qualifying freelance work",
    );
    expect(contract).toMatchObject({ frequency: "per_event" });
    expect(contract?.description).toContain("120 days");
    expect(contract?.kind).not.toBe("prompt");
    expect(validateProfile({ ...ca, californiaFreelanceContractTotalUsd: -1 })).not.toEqual([]);
  });

  it("counts covered workers across states and states the shorter hire-training window", () => {
    const cross = { ...ca, employeeCount: 1, multistate: [{ state: "NV", employeeCount: 4 }] };
    const title = "sexual harassment prevention";
    expect(get({ ...cross, multistate: [{ state: "NV", employeeCount: 3 }] }, title)).toBeUndefined();
    expect(get(cross, title)?.description).toContain("30 calendar days or 100 hours");
    expect(get({ ...ca, employeeCount: 1, californiaHarassmentCoveredWorkerCount: 5 }, title)).toBeDefined();
    expect(get({ ...nv, employeeCount: 5 }, title)).toBeUndefined();
  });

  it("keeps CA SDI payment timing assigned while retaining quarterly wage reporting", () => {
    const p = { ...ca, employeeCount: 1, californiaPayrollRegistered: true };
    const sdi = get(p, "State Disability Insurance and Paid Family Leave");
    expect(sdi?.description).toContain("DE 88");
    expect(sdi?.description).toContain("can be due sooner");
    expect(sdi?.nextDue).toBeUndefined();
    expect(get(p, "File wage reports and pay unemployment")?.frequency).toBe("quarterly");
  });

  it("counts employees in all locations for pay-scale postings with a California employee", () => {
    const title = "Include the pay scale";
    const p = { ...ca, employeeCount: 1, multistate: [{ state: "NV", employeeCount: 14 }] };
    expect(get(p, title)?.description).toContain("including remote jobs");
    expect(get({ ...p, employeeCount: 0 }, title)).toBeUndefined();
    expect(get({ ...p, multistate: [{ state: "NV", employeeCount: 13 }] }, title)).toBeUndefined();
  });

  it("does not infer a workplace violence plan exemption merely from small headcount", () => {
    const title = "Check California workplace violence";
    const plan = get({ ...ca, employeeCount: 2 }, title);
    expect(plan?.kind).toBe("prompt");
    expect(plan?.description).toContain("closed to the public");
    expect(get(ca, title)).toBeUndefined();
  });

  it("includes the February workplace rights notice for California employers", () => {
    const p = { ...ca, employeeCount: 1 };
    const notice = get(p, "annual California workplace rights notice");
    expect(notice?.nextDue).toBe("2027-02-01");
    expect(notice?.description).toContain("Posting alone");
    expect(get(ca, "annual California workplace rights notice")).toBeUndefined();
  });

  it("only emits an active breach filing after confirmation and reports the distinct AG window", () => {
    const title = "Notify affected California residents";
    expect(get(ca, title)).toBeUndefined();
    const breach = get({ ...nv, hasCaliforniaNotifiableDataBreach: true }, title);
    expect(breach?.description).toContain("more than 500 California residents");
    expect(breach?.description).toContain("15 calendar days after notifying consumers");
    expect(breach?.nextDue).toBeUndefined();
  });

  it("does not confuse DE 542 with the federal 1099 or the written contract", () => {
    const check = get(
      { ...ca, largestContractorPaymentUsd: 600 },
      "whether to file the California independent contractor",
    );
    expect(check?.kind).toBe("prompt");
    expect(
      get(
        { ...ca, largestContractorPaymentUsd: 800, californiaIndependentContractorReportRequired: false },
        "DE 542",
      ),
    ).toBeUndefined();
    const report = get(
      { ...nv, californiaIndependentContractorReportRequired: true },
      "Report the covered California independent contractor",
    );
    expect(report?.description).toContain("20 calendar days");
    expect(report?.description).toContain("whichever comes first");
  });

  it("labels the current and upcoming statewide wage values, without overriding a higher local or sector rate", () => {
    const wage = get({ ...ca, employeeCount: 1 }, "applicable California minimum wage");
    expect(wage?.description).toContain("$16.90 per hour in 2026");
    expect(wage?.description).toContain("$17.40 per hour starting January 1, 2027");
    expect(wage?.description).toContain("higher local or industry wage");
    expect(get(ca, "applicable California minimum wage")).toBeUndefined();
  });
});
