import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const date = "2027-01-02";
const nv: BusinessProfile = {
  state: "NV",
  county: "Clark",
  city: "Las Vegas",
  entityType: "llc",
  isFormed: true,
};
const ca: BusinessProfile = { ...nv, state: "CA", county: "San Francisco", city: "San Francisco" };
const checks = (p: BusinessProfile, asOf = date) =>
  evaluate(p, { asOf }).items.filter((i) => i.ruleId === "nv.tax-checks");
const item = (p: BusinessProfile, key: string) => checks(p).find((i) => i.id.endsWith(`:${key}`));
const roles = [
  "nv-commerce-tax-filer",
  "nv-mbt-account",
  "nv-commerce-tax-credit-claimant",
  "nv-registered-marketplace-only",
  "nv-use-tax-account",
];

describe("Nevada tax duties verified January 2027", () => {
  it("uses the enacted electronic channel only from December 7 and preserves meaningful exceptions", () => {
    expect(checks(nv, "2026-12-06").some((i) => i.id.endsWith(":electronic"))).toBe(false);
    expect(checks(nv, "2026-12-07").some((i) => i.id.endsWith(":electronic"))).toBe(true);
    const e = item(nv, "electronic")!;
    expect(e.description).toContain("where the Department portal accepts them");
    expect(e.description).toContain("at least 20 days");
    expect(e.description).toContain("$10,000 electronic-payment rule");
    expect(e.description).toContain("more than four hours");
    expect(e.description).toContain("attestation");
    expect(e.url).toContain("https://www.leg.state.nv.us/Register/2026Register/R081-26AP.pdf");
    expect(e.nextDue).toBeUndefined();
    expect(checks(ca)).toEqual([]);
  });

  it("does not treat worldwide revenue as Nevada gross revenue or exempt sole proprietors", () => {
    for (const entityType of ["llc", "sole_proprietorship", "c_corp"] as const) {
      const p = { ...nv, entityType, annualRevenue: 5_000_000 };
      const c = item(p, "commerce-return")!;
      expect(c.kind).toBe("prompt");
      expect(c.description).toContain("no ordinary annual return is required at or below the threshold");
      expect(c.description).toContain("Separate entities do not combine returns");
      expect(c.description).toContain("total worldwide receipts alone do not establish tax");
      expect(evaluate(p, { asOf: date }).items.find((i) => i.id === "state.entity-tax:NV")).toBeUndefined();
    }
    expect(
      item({ ...nv, entityType: "nonprofit", hasTaxExemptStatus: true }, "commerce-return"),
    ).toBeUndefined();
  });

  it("separates classification, extension, credit and ordinary commerce return", () => {
    const p = { ...nv, activities: ["nv-commerce-tax-filer", "nv-commerce-tax-credit-claimant"] };
    expect(item(p, "commerce-classification")?.description).toContain("Apply for Department approval");
    expect(item(p, "commerce-extension")?.description).toContain("up to 30 additional days");
    expect(item(p, "commerce-extension")?.description).toContain("0.75%");
    expect(item(p, "commerce-credit")?.description).toContain("50% of Commerce Tax actually paid");
    expect(item(p, "commerce-credit")?.description).toContain("four quarters");
    expect(item(nv, "commerce-credit")).toBeUndefined();
    expect(item(p, "commerce-return")?.kind).toBe("obligation");
    expect(item(p, "commerce-return")?.nextDue).toBe("2027-08-16");
    const cal = buildCalendar(p, { from: date, to: "2027-12-31" });
    expect(cal.events.filter((e) => e.itemId.startsWith("nv.tax-checks:")).map((e) => e.date)).toEqual([
      "2027-08-16",
    ]);
    expect(toICS(cal.events)).toContain("DTSTART;VALUE=DATE:20270816");
    expect(
      buildCalendar({ ...nv, annualRevenue: 5_000_000 }, { from: date, to: "2027-12-31" }).events.some((e) =>
        e.itemId.startsWith("nv.tax-checks:"),
      ),
    ).toBe(false);
  });

  it("covers payroll returns including zero-wage open accounts, not ordinary nonemployers", () => {
    expect(item(nv, "mbt-return")).toBeUndefined();
    const p = { ...nv, employeeCount: 1 };
    const m = item(p, "mbt-return")!;
    expect(m.description).toContain("including zero-wage periods");
    expect(m.description).toContain("1.17%");
    expect(m.description).toContain("$50,000");
    expect(m.description).toContain("not an employee withholding");
    expect(item({ ...nv, activities: ["nv-mbt-account"] }, "mbt-return")).toBeDefined();
    expect(item({ ...p, naics: "522110" }, "mbt-special-class")?.description).toContain("1.554%");
    expect(item({ ...p, naics: "212230" }, "mbt-special-class")?.description).toContain(
      "without the general $50,000 exemption",
    );
    expect(item({ ...p, naics: "541511" }, "mbt-special-class")).toBeUndefined();
    expect(item(p, "mbt-health-deductions")?.description).toContain("employer HSA contributions");
    expect(item(p, "mbt-health-deductions")?.description).toContain("may carry to the following quarter");
    expect(item({ ...ca, multistate: [{ state: "NV", employeeCount: 1 }] }, "mbt-return")).toBeDefined();
    expect(item({ ...ca, multistate: [{ state: "NV", salesUsd: 500_000 }] }, "mbt-return")).toBeUndefined();
  });

  it("identifies consumer use tax independently of seller registration", () => {
    const p = { ...nv, sellsTaxableGoods: false, naics: "541511" };
    const u = item(p, "consumer-use")!;
    expect(u.description).toContain("service-based businesses must register");
    expect(u.description).toContain("county rate");
    expect(u.description).toContain("permit is free");
    expect(item({ ...ca, multistate: [{ state: "NV", employeeCount: 1 }] }, "consumer-use")).toBeUndefined();
  });

  it("does not assert remote marketplace-only permits, and handles a strict receipts boundary", () => {
    const remote = (salesUsd: number, activities?: string[]) => ({
      ...ca,
      sellsTaxableGoods: true,
      multistate: [{ state: "NV", salesUsd }],
      activities,
    });
    const regular = (p: BusinessProfile) =>
      evaluate(p, { asOf: date }).items.filter((i) => i.ruleId === "state.sales-tax" && i.state === "NV");
    const m = item(remote(100_000), "marketplace")!;
    expect(m.description).toContain("more than $100,000");
    expect(m.description).toContain("at least 200");
    expect(m.description).toContain("registered collecting marketplace facilitators");
    expect(regular(remote(1_000_000, ["nv-registered-marketplace-only"]))).toEqual([]);
    expect(regular(remote(100_000, ["nv-direct-retail-sales"]))).toEqual([]);
    expect(regular(remote(100_001, ["nv-direct-retail-sales"]))).toHaveLength(2);
    expect(regular(remote(100_001))).toEqual([]);
    expect(
      regular({
        ...remote(1_000_000, ["nv-registered-marketplace-only"]),
        multistate: [{ state: "NV", salesUsd: 1_000_000, hasProperty: true }],
      }),
    ).toEqual([]);
    expect(
      regular({ ...nv, sellsTaxableGoods: true, activities: ["nv-registered-marketplace-only"] }),
    ).toHaveLength(2);
    expect(item(remote(1), "consumer-use")).toBeUndefined();
  });

  it("localizes all ten verified roots from official sources without unrelated calendar events", () => {
    const p = { ...nv, activities: roles, employeeCount: 1, naics: "522110" };
    const result = evaluate(p, { asOf: date });
    const original = checks(p);
    const translated = localize(result, es).items.filter((i) => i.ruleId === "nv.tax-checks");
    expect(original).toHaveLength(10);
    expect(translated).toHaveLength(10);
    for (const i of original) {
      const s = translated.find((x) => x.id === i.id)!;
      expect(s.title).not.toEqual(i.title);
      expect(s.description).not.toEqual(i.description);
      expect(s.url).toEqual(i.url);
      expect(i.jurisdiction).toEqual("state");
      expect(i.state).toEqual("NV");
    }
    expect(checks({ ...ca, activities: roles }).map((i) => i.state)).toEqual(Array(10).fill("NV"));
  });
});
