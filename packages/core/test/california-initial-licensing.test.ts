import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, planLaunch } from "../src";
import { stateInfo } from "../src/data";

const plan = (city: string, county: string) =>
  planLaunch({ state: "CA", city, county, entityType: "llc" }, { startDate: "2026-12-11" });
const step = (city: string, county: string, title: string) =>
  plan(city, county).steps.find((s) => s.item.title === title);

describe("California initial filings and licenses", () => {
  const visalia = { state: "CA", city: "Visalia", county: "Tulare", entityType: "llc" } as const;
  const dates = { from: "2027-01-01", to: "2027-12-31" };
  const eventFor = (key: string, profile = {}) =>
    buildCalendar({ ...visalia, isFormed: true, ...profile }, dates).events.find((event) =>
      event.itemId.includes(key),
    );

  it("separates a projected 90-day filing date from a confirmed registration", () => {
    const projected = step("Visalia", "Tulare", "File the initial California Statement of Information");
    expect(projected).toMatchObject({ estimatedDeadline: "2027-03-18", item: { cost: { amount: 20 } } });
    expect(projected?.legalDeadline).toBeUndefined();
    expect(eventFor("ca-initial-statement")).toBeUndefined();
    const confirmed = { formationDate: "2026-12-17" };
    const actual = planLaunch({ ...visalia, ...confirmed }, { startDate: "2026-12-11" }).steps.find(
      (s) => s.item.ruleId === "state.ca-initial-statement",
    );
    expect(actual?.item.nextDue).toBe("2027-03-17");
    expect(actual?.estimatedDeadline).toBeUndefined();
    expect(eventFor("ca-initial-statement", confirmed)?.date).toBe("2027-03-17");
  });

  it("shows Form 3536 as conditional until California-source income is known", () => {
    const unknown = step(
      "Visalia",
      "Tulare",
      "Check whether the California LLC fee applies (Form 3536)",
    )?.item;
    expect(unknown).toMatchObject({ kind: "prompt", frequency: "ongoing" });
    expect(unknown?.nextDue).toBeUndefined();
    expect(eventFor("llc-fee")).toBeUndefined();
    expect(eventFor("llc-fee", { californiaLlcTotalIncomeUsd: 249_999 })).toBeUndefined();
    expect(eventFor("llc-fee", { californiaLlcTotalIncomeUsd: 250_000 })?.date).toBe("2027-06-15");
    expect(eventFor("llc-fee", { californiaLlcTotalIncomeUsd: 250_000, fiscalYearEndMonth: 6 })?.date).toBe(
      "2027-12-15",
    );
  });

  it.each([
    [
      "Visalia",
      "Tulare",
      "Apply for a Visalia business tax certificate",
      "Renew a Visalia business tax certificate",
    ],
    [
      "Berkeley",
      "Alameda",
      "Apply for a new Berkeley business license",
      "Renew Berkeley business license tax",
    ],
    [
      "Alameda",
      "Alameda",
      "Obtain a City of Alameda business license",
      "Renew the City of Alameda business license",
    ],
    [
      "Palo Alto",
      "Santa Clara",
      "Register for a Palo Alto Business Registry Certificate",
      "Renew the Palo Alto Business Registry Certificate",
    ],
  ])("separates the first %s application from its renewal", (city, county, first, renewal) => {
    expect(step(city, county, first)).toMatchObject({ phase: "license", item: { frequency: "once" } });
    expect(step(city, county, renewal)?.phase).toBe("operate");
  });

  it("includes zoning clearance for a business in Alameda", () => {
    expect(
      step("Alameda", "Alameda", "Obtain Alameda zoning clearance for your business location"),
    ).toBeDefined();
  });
});

describe("California formation fees and agency sources", () => {
  it("includes the domestic LLC filing fee in the launch checklist and one-time cost lines", () => {
    const profile = { state: "CA", county: "Sacramento", city: "Sacramento", entityType: "llc" } as const;
    const launch = planLaunch(profile, { startDate: "2026-12-13" });
    const filing = launch.steps.find((s) => s.item.ruleId === "state.formation");
    expect(filing).toMatchObject({
      phase: "form",
      item: { cost: { basis: "flat", amount: 70, currency: "USD" } },
    });
    expect(launch.costs.lines.find((line) => line.id === filing?.item.id)).toMatchObject({
      amount: 70,
      frequency: "once",
      perYear: 0,
    });
    expect(
      evaluate({ ...profile, isFormed: true }).items.some((item) => item.ruleId === "state.formation"),
    ).toBe(false);
  });

  it("links EDD payroll guidance separately from DIR workplace notices", () => {
    const state = stateInfo("CA");
    expect(state.labor.url).toEqual(["https://edd.ca.gov/en/payroll_taxes/"]);
    expect(state.links.laborPosters).toContain("https://www.dir.ca.gov/dlse/RequiredPosters.html");
  });
});
