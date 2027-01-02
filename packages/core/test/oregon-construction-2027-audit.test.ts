import { buildCalendar, evaluate, localize, planLaunch, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import duties from "../data/duties/OR.json";
import source from "../data/sources/OR.json";
import enL from "../src/locales/en/messages/local.json";
import esL from "../src/locales/es/messages/local.json";
import enC from "../src/locales/en/messages/common.json";
import esC from "../src/locales/es/messages/common.json";
import { expect, it } from "vitest";
const base: BusinessProfile = {
  state: "OR",
  city: "Portland",
  county: "Multnomah",
  entityType: "llc",
  employeeCount: 1,
  isFormed: true,
};
const asOf = "2027-01-02";
const S = "or-construction-labor-contractor",
  PAY = "or-construction-labor-contractor-direct-payroll",
  SP = "or-construction-labor-contractor-sponsor",
  U = "or-construction-labor-user",
  D = "or-construction-direct-contractor",
  O = "or-construction-project-owner",
  F = "or-construction-first-tier-subcontractor";
const rootRows = duties.filter(
  (x) => x.id === "construction-labor-licensing" || x.id.startsWith("construction-audit-"),
);
const ids = new Set(rootRows.map((x) => "state.duties:OR:or." + x.id));
const found = (p: BusinessProfile) => evaluate(p, { asOf }).items.filter((i) => ids.has(i.id));
const all = [S, PAY, SP, U, D, O, F];
const get = (p: BusinessProfile, k: string) => found(p).find((i) => i.id.endsWith(k));
const en = { ...enL, ...enC } as Record<string, string>,
  tr = { ...esL, ...esC } as Record<string, { text: string; of: string }>,
  src = source as Record<string, string>;
it("counts ten distinct roots and only one generic construction scope check", () => {
  expect(rootRows).toHaveLength(10);
  expect(found({ ...base, activities: all })).toHaveLength(10);
  expect(found({ ...base, naics: "236220" })).toHaveLength(1);
  expect(found({ ...base, activities: ["construction"] })).toHaveLength(1);
  expect(found({ ...base, naics: "541511" })).toHaveLength(0);
});
it.each(rootRows)("source and exact Spanish for %s", (row) => {
  const p = { ...base, activities: all },
    r = evaluate(p, { asOf }),
    l = localize(r, es);
  const i = r.items.find((x) => x.id === "state.duties:OR:or." + row.id),
    si = l.items.find((x) => x.id === i?.id);
  const tk = Object.keys(en).find((k) => en[k] === row.title),
    dk = Object.keys(en).find((k) => en[k] === row.description);
  expect(i?.title).toBe(row.title);
  expect(i?.description).toBe(row.description);
  expect(si?.title).toBe(tr[tk ?? ""]?.text);
  expect(si?.description).toBe(tr[dk ?? ""]?.text);
  expect(i?.url).toEqual(row.sources.map((v) => src[v]));
  expect(si?.url).toEqual(i?.url);
  expect(i?.kind).toBe("prompt");
  expect(i?.verificationLevel).toBe("requirement");
  expect(i?.frequency).toBe("ongoing");
  expect(i?.nextDue).toBeUndefined();
});
it.each([
  [U, 1],
  [S, 3],
  [SP, 4],
  [PAY, 5],
  [D, 3],
  [O, 3],
  [F, 1],
] as const)("limits explicit role %s to its %s items", (role, num) => {
  expect(found({ ...base, activities: [role] })).toHaveLength(num);
});
it.each([U, S, SP, PAY, D, O, F])(
  "applies actual Oregon-specific role despite out-of-state home, no synthetic unrelated Oregon items %s",
  (role) => {
    const p = { ...base, state: "WA", city: "Seattle", county: "King", employeeCount: 0, activities: [role] };
    const r = evaluate(p, { asOf }),
      f = r.items.filter((i) => ids.has(i.id));
    expect(f.length).toBeGreaterThan(0);
    expect(
      r.items.filter((i) => i.state === "OR" && i.jurisdiction === "state").every((i) => ids.has(i.id)),
    ).toBe(true);
  },
);
it.each<BusinessProfile>([
  { ...base, state: "WA", city: "Seattle", county: "King", naics: "236220" },
  {
    ...base,
    state: "WA",
    city: "Seattle",
    county: "King",
    naics: "236220",
    multistate: [{ state: "OR", employeeCount: 1 }],
  },
  {
    ...base,
    state: "WA",
    city: "Seattle",
    county: "King",
    naics: "236220",
    multistate: [{ state: "OR", salesUsd: 90000 }],
  },
  { ...base, activities: ["farm-labor-contractor-licensing"] },
])("does not infer Oregon construction program from generic remote/similar profile %#", (p) =>
  expect(found(p)).toHaveLength(0),
);
it("distinguishes actual buyer criminal/civil provisions and separate CCB licensing", () => {
  const i = get({ ...base, activities: [U] }, "construction-labor-licensing");
  expect(i?.description).toContain("retain a copy");
  expect(i?.description).toContain("January 1, 2027");
  expect(i?.description).toContain("Class A misdemeanor");
  expect(i?.description).toContain("prior conviction");
  expect(i?.description).toContain("CCB licensure alone does not excuse");
  expect(i?.description).toContain("ORS 658.465");
});
it("captures covered supplier license, max employee bond and sponsored recruiter boundaries", () => {
  const p = { ...base, activities: [SP] },
    i = get(p, "construction-audit-license"),
    b = get(p, "construction-audit-security"),
    e = get(p, "construction-audit-endorsement");
  expect(i?.description).toContain("$150");
  expect(i?.description).toContain("at least 30 days before expiry");
  expect(i?.description).toContain("bona fide staffing agencies");
  expect(b?.description).toContain("$10,000");
  expect(b?.description).toContain("$30,000");
  expect(e?.description).toContain("WH-37");
  expect(e?.description).toContain("WH-36");
  expect(get({ ...base, activities: [S] }, "construction-audit-endorsement")).toBeUndefined();
});
it("keeps direct-pay certified payroll apart from recruiting-only", () => {
  const p = { ...base, activities: [PAY] },
    i = get(p, "construction-audit-certified-payroll");
  expect(i?.description).toContain("35 days from starting each contract");
  expect(i?.description).toContain("or through their agent");
  expect(i?.description).toContain("out-of-state construction jobs");
  expect(get({ ...base, activities: [S] }, "construction-audit-certified-payroll")).toBeUndefined();
  expect(get({ ...base, activities: [S] }, "construction-audit-pay-statements")).toBeUndefined();
  expect(get(p, "construction-audit-pay-statements")).toBeDefined();
});
it("correctly models SB426 one statute role and distinct record/cure duties", () => {
  const p = { ...base, activities: [O] },
    i = get(p, "construction-audit-joint-wage-liability"),
    c = get(p, "construction-audit-wage-cure"),
    f = get(p, "construction-audit-subcontract-records");
  expect(i?.description).toContain("January 1, 2026");
  expect(i?.description).toContain("at any tier");
  expect(i?.description).toContain("OR not covered");
  expect(i?.description).toContain("five or fewer residential/commercial units");
  expect(i?.description).toContain("ORS 670.600");
  expect(c?.description).toContain("21 calendar days from certified delivery");
  expect(c?.description).toContain("within two years");
  expect(f?.description).toContain("preceding five years");
  expect(f?.description).toContain("mere record failure alone is not enough");
  expect(get({ ...base, activities: [F] }, "construction-audit-joint-wage-liability")).toBeUndefined();
});
it("no guessed dates for license, specific project, contract payroll or wage claim", () => {
  const p = { ...base, activities: all },
    events = buildCalendar(p, { from: asOf, to: "2027-12-31" }).events;
  expect(events.filter((e) => ids.has(e.itemId))).toHaveLength(0);
  const ics = toICS(events);
  for (const row of rootRows) {
    expect(ics).not.toContain(row.title);
  }
  expect(planLaunch(p, { startDate: asOf }).result.items.filter((i) => ids.has(i.id))).toHaveLength(10);
});

it("keeps construction, lodging and vendor tax synthetic roles independent when combined", () => {
  const p = {
    state: "WA",
    city: "Seattle",
    county: "King",
    entityType: "llc",
    employeeCount: 0,
    isFormed: true,
  } as BusinessProfile;
  const or = (activities: BusinessProfile["activities"]) =>
    evaluate({ ...p, activities }, { asOf: "2027-01-02" }).items.filter(
      (i) => i.state === "OR" && i.jurisdiction === "state",
    );
  const clc = or(["or-construction-labor-contractor", "public-works"]);
  const lodging = or(["or-transient-lodging-collector", "construction"]);
  const vendor = or(["or-tax-qsbs-gain", "construction", "hotel"]);
  const combined = or([
    "or-construction-labor-contractor",
    "or-transient-lodging-collector",
    "or-tax-qsbs-gain",
  ]);
  expect(clc.length).toBeGreaterThan(0);
  expect(clc.every((i) => i.id.includes("construction"))).toBe(true);
  expect(lodging).toHaveLength(8);
  expect(lodging.every((i) => i.id.includes("lodging"))).toBe(true);
  expect(vendor.map((i) => i.id)).toEqual(["state.duties:OR:or.tax-audit-qsbs"]);
  expect(combined.map((i) => i.id).sort()).toEqual([...clc, ...lodging, ...vendor].map((i) => i.id).sort());
});
