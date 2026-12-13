import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, toICS, type BusinessProfile } from "../src";

const profile = (city: string, county: string, extra: Partial<BusinessProfile> = {}): BusinessProfile => ({
  entityType: "llc",
  state: "CA",
  city,
  county,
  ...extra,
});
const asOf = "2026-12-09";
const items = (p: BusinessProfile) => evaluate(p, { asOf }).items;
const byTitle = (p: BusinessProfile, part: string) => items(p).find((i) => i.title.includes(part));

describe("California local filing corrections", () => {
  it("files in the principal California county and uses the FBN filing date for expiration", () => {
    const p = profile("Bakersfield", "Kern", { usesTradeName: true });
    const initial = byTitle(p, "fictitious business name statement");
    expect(initial).toMatchObject({ jurisdiction: "county", authority: "Kern County — County clerk" });
    expect(initial?.deadline).toContain("40 days");
    expect(initial?.description).toContain("not in every county");
    expect(initial?.nextDue).toBeUndefined();
    const renewal = byTitle(
      { ...p, californiaFictitiousNameFiledOn: "2024-02-29" },
      "fictitious business name",
    );
    expect(renewal?.nextDue).toBe("2029-02-28");
    expect(renewal?.renewal).toContain("five-year expiration");
  });

  it.each([
    ["Bakersfield", "Kern", "Renew Bakersfield business tax certificate", "2027-07-01", "July 31"],
    ["Berkeley", "Alameda", "Renew Berkeley business license tax", "2027-01-01", "March 1"],
    [
      "Los Angeles",
      "Los Angeles",
      "File the Los Angeles annual business tax renewal",
      "2027-01-01",
      "February",
    ],
  ])("keeps %s due dates separate from penalty or grace cutoffs", (city, county, title, due, grace) => {
    const { events } = buildCalendar(profile(city, county), { from: asOf, to: "2027-12-31" });
    const relevant = events.filter((e) => e.title.includes(title));
    expect(relevant.map(({ date }) => date)).toEqual([due]);
    expect(relevant[0]?.deadline).toContain(grace);
    expect(toICS(relevant)).toContain(`DTSTART;VALUE=DATE:${due.replaceAll("-", "")}`);
  });

  it("keeps the Los Angeles annual filing for small businesses that may qualify for an exemption", () => {
    const la = byTitle(
      profile("Los Angeles", "Los Angeles", { annualRevenue: 100_000 }),
      "File the Los Angeles annual business tax renewal",
    );
    expect(la?.description).toContain("worldwide gross receipts were $100,000 or less");
    expect(la?.description).toContain("files the renewal on time");
  });

  it("does not assume Fresno's assigned six-month or annual period", () => {
    const tax = byTitle(profile("Fresno", "Fresno"), "Renew Fresno business tax");
    expect(tax?.description).toContain("every six months");
    expect(tax?.deadline).toContain("30 days");
    expect(tax?.recurrence).toBeUndefined();
    expect(tax?.nextDue).toBeUndefined();
  });

  it("uses Irvine license expiration rather than the penalty date", () => {
    const license = byTitle(profile("Irvine", "Orange"), "Renew Irvine business license");
    expect(license?.deadline).toBe("Renew by the expiration date on the license");
    expect(license?.description).toContain("60 days after");
  });

  it("does not add a mandatory general license to an unincorporated San Diego County profile", () => {
    const p = profile("Alpine", "San Diego", { inUnincorporatedArea: true });
    const item = byTitle(p, "activity-specific permits in unincorporated San Diego County");
    expect(item?.kind).toBe("prompt");
    expect(item?.description).toContain("does not require a general business license");
    expect(items(p).find((i) => i.ruleId === "local.business-license")?.kind).not.toBe("obligation");
    expect(
      byTitle(profile("San Diego", "San Diego"), "Obtain and renew San Diego Business Tax Certificate"),
    ).toBeDefined();
  });

  it("gates unincorporated-only lodging filings without suppressing other county duties", () => {
    const p = profile("San Diego", "San Diego", { activities: ["lodging"] });
    expect(byTitle(p, "San Diego County transient occupancy tax return")).toBeUndefined();
    expect(items(p).some((i) => i.title.includes("business personal property return"))).toBe(true);
    const uncertain = profile("Alpine", "San Diego", { activities: ["lodging"] });
    const prompt = byTitle(uncertain, "Check whether county lodging tax applies");
    expect(prompt?.kind).toBe("prompt");
    expect(prompt?.nextDue).toBeUndefined();
    expect(
      byTitle({ ...uncertain, inUnincorporatedArea: true }, "San Diego County transient occupancy")
        ?.frequency,
    ).toBe("quarterly");
  });

  it("applies Placer's monthly schedule only when prior-fiscal-year tax collected exceeds $400,000", () => {
    const p = profile("Tahoe City", "Placer", { inUnincorporatedArea: true, activities: ["lodging"] });
    const title = "Placer County transient occupancy tax return";
    expect(byTitle(p, title)).toMatchObject({ frequency: "ongoing" });
    expect(byTitle(p, title)?.nextDue).toBeUndefined();
    expect(byTitle({ ...p, placerTotCollectedPriorFiscalYearUsd: 400_000 }, title)?.frequency).toBe(
      "quarterly",
    );
    const monthly = { ...p, placerTotCollectedPriorFiscalYearUsd: 400_001 };
    expect(byTitle(monthly, title)?.frequency).toBe("monthly");
    const { events } = buildCalendar(monthly, { from: "2027-01-01", to: "2027-03-31" });
    expect(events.filter((e) => e.title.includes(title)).map((e) => e.date)).toEqual([
      "2027-01-31",
      "2027-02-28",
      "2027-03-31",
    ]);
  });
});
