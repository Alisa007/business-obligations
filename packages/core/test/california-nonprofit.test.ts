import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const ca: BusinessProfile = { state: "CA", county: "Alameda", city: "Oakland", entityType: "nonprofit" };
const asOf = "2026-12-14";
const get = (p: BusinessProfile) =>
  evaluate(p, { asOf }).items.filter((i) => i.ruleId === "state.ca-nonprofit");

describe("California nonprofit audit", () => {
  it("separates initial charity registration from state and federal tax recognition", () => {
    const items = get({ ...ca, isFormed: false });
    expect(items.map((i) => i.id.split(":").at(-1))).toEqual(["ct1", "exempt"]);
    expect(items[0]?.description).toContain("30 days of receiving their first charitable assets");
    expect(items[1]?.description).toMatch(/3500A.*IRS letter.*3500/);
    expect(
      get({ ...ca, isFormed: true, hasTaxExemptStatus: true }).find((i) => i.id.endsWith(":exempt")),
    ).toBeDefined();
  });

  it("covers annual obligations separately without assigning a date or owner-specific status", () => {
    const profile = { ...ca, isFormed: true, dissolutionDate: "2027-01-02", annualRevenue: 10_000 };
    const items = get(profile);
    expect(items).toHaveLength(10);
    expect(items.find((i) => i.id.endsWith(":rrf1"))?.description).toMatch(
      /15 days.*990-PF without Schedule B.*CT-TR-1/,
    );
    expect(items.find((i) => i.id.endsWith(":ftb199"))?.description).toMatch(/normally \$50,000 or less/);
    expect(items.find((i) => i.id.endsWith(":ftb109"))?.description).toMatch(/\$1,000 in gross unrelated/);
    expect(items.find((i) => i.id.endsWith(":audit"))?.description).toContain("qualifying government grants");
    expect(items.find((i) => i.id.endsWith(":fundraiser"))?.description).toContain("written contract");
    expect(items.find((i) => i.id.endsWith(":sales"))?.description).toContain(
      "not a blanket sales tax exemption",
    );
    expect(items.find((i) => i.id.endsWith(":property"))?.description).toContain("county assessor");
    expect(items.find((i) => i.id.endsWith(":dissolution"))?.description).toContain(
      "Attorney General’s waiver",
    );
    expect(
      items.every(
        (i) => i.kind === "prompt" && i.due === undefined && i.url.length === 1 && !!i.provenance.checkedOn,
      ),
    ).toBe(true);
    const { events } = buildCalendar(profile, { from: "2027-01-01", to: "2027-12-31" });
    expect(events.some((e) => e.itemId.startsWith("state.ca-nonprofit"))).toBe(false);
    expect(toICS(events)).not.toContain("CA charity");
    const translated = localize(evaluate(profile, { asOf }), es).items.filter(
      (i) => i.ruleId === "state.ca-nonprofit",
    );
    expect(translated).toHaveLength(10);
    expect(
      translated.every((i, n) => i.title !== items[n]?.title && i.description !== items[n]?.description),
    ).toBe(true);
  });

  it("does not apply to LLCs or nonprofits with no California presence", () => {
    expect(get({ ...ca, entityType: "llc" })).toEqual([]);
    expect(get({ ...ca, state: "NV", county: "Washoe", city: "Reno" })).toEqual([]);
    expect(get({ ...ca, formationState: "NV", isFormed: true, dissolutionDate: "2027-01-02" })).toHaveLength(
      9,
    );
  });
});
