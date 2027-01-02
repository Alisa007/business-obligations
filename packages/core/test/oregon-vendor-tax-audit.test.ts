import { buildCalendar, evaluate, localize, planLaunch, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import dutyRows from "../data/duties/OR.json";
import sources from "../data/sources/OR.json";
import enCommon from "../src/locales/en/messages/common.json";
import esCommon from "../src/locales/es/messages/common.json";
import enMessages from "../src/locales/en/messages/local.json";
import esMessages from "../src/locales/es/messages/local.json";
import { expect, it } from "vitest";
const base: BusinessProfile = {
  state: "OR",
  city: "Portland",
  county: "Multnomah",
  entityType: "llc",
  isFormed: true,
  employeeCount: 1,
};
const asOf = "2027-01-02";
const large = "or-state-contract-large-provider",
  small = "or-state-contract-small-provider",
  owner = "or-state-contract-owner",
  change = "or-state-contract-change",
  request = "or-tax-certificate-applicant",
  bonus = "or-tax-bonus-depreciation",
  qsbs = "or-tax-qsbs-gain",
  jobs = "or-qjctc-applicant";
const ids = [
  "or-state-contract-tax-certificate",
  "tax-audit-owner",
  "tax-audit-small-attestation",
  "tax-audit-recertification",
  "tax-audit-tcc-request",
  "tax-audit-tcc-good-standing",
  "tax-audit-bonus-depreciation",
  "tax-audit-qsbs",
  "tax-audit-qjctc",
  "or-pte-e-election",
];
const isNew = (i: { id: string }) => ids.some((k) => i.id === "state.duties:OR:or." + k);
const found = (p: BusinessProfile, date = asOf) => evaluate(p, { asOf: date }).items.filter(isNew);
const en = { ...enCommon, ...enMessages } as Record<string, string>;
const español = { ...esCommon, ...esMessages } as Record<string, { text: string; of: string }>;
const registry = sources as Record<string, string>;

it.each(ids)("matches complete bilingual %s operation and official primary sources", (k) => {
  const p: BusinessProfile = {
    ...base,
    entityType: "s_corp",
    activities: [large, small, owner, change, request, bonus, qsbs, jobs],
  };
  const result = evaluate(p, { asOf });
  const i = result.items.find((x) => x.id === "state.duties:OR:or." + k);
  const seed = dutyRows.find((x) => x.id === k);
  expect(i?.title).toBe(seed?.title);
  expect(i?.description).toBe(seed?.description);
  expect(i?.url).toEqual(seed?.sources.map((x) => registry[x]));
  expect(i?.url?.length).toBeGreaterThanOrEqual(2);
  expect(i?.state).toBe("OR");
  expect(i?.kind).toBe("prompt");
  expect(i?.verificationLevel).toBe("requirement");
  expect(i?.frequency).toBe("ongoing");
  expect(i?.nextDue).toBeUndefined();
  const loc = localize(result, es).items.find((x) => x.id === i?.id);
  const keyFor = (value: string | undefined) => Object.keys(en).find((key) => en[key] === value);
  expect(loc?.title).toBe(español[keyFor(i?.title) ?? ""]?.text);
  expect(loc?.description).toBe(español[keyFor(i?.description) ?? ""]?.text);
  expect(loc?.url).toEqual(i?.url);
});
it.each([
  [
    [large],
    [
      "or-state-contract-tax-certificate",
      "tax-audit-recertification",
      "tax-audit-tcc-request",
      "tax-audit-tcc-good-standing",
    ],
  ],
  [[small], ["tax-audit-small-attestation"]],
  [[owner], ["tax-audit-owner", "tax-audit-tcc-request", "tax-audit-tcc-good-standing"]],
  [
    [change],
    [
      "or-state-contract-tax-certificate",
      "tax-audit-recertification",
      "tax-audit-tcc-request",
      "tax-audit-tcc-good-standing",
    ],
  ],
  [[request], ["tax-audit-tcc-request", "tax-audit-tcc-good-standing"]],
  [[bonus], ["tax-audit-bonus-depreciation"]],
  [[qsbs], ["tax-audit-qsbs"]],
  [[jobs], ["tax-audit-qjctc"]],
  [["public-works"], ["or-state-contract-tax-certificate"]],
  [[], []],
] as [string[], string[]][])("scopes exact roles %j independently", (activities, expected) => {
  const p = { ...base, activities };
  const items = found(p);
  expect(items.map((i) => i.id.split("state.duties:OR:or.")[1]).sort()).toEqual([...expected].sort());
  expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
  const cal = buildCalendar(p, { from: asOf, to: "2027-12-31" });
  expect(cal.events.filter((i) => ids.some((id) => i.itemId === "state.duties:OR:or." + id))).toHaveLength(0);
  expect(toICS(cal.events)).not.toContain("Oregon state contract tax compliance");
  expect(planLaunch(p, { startDate: asOf }).result.items.filter(isNew)).toHaveLength(items.length);
});
it.each<BusinessProfile>([
  { ...base, state: "WA", city: "Seattle", county: "King", employeeCount: 0, activities: [large] },
  {
    ...base,
    state: "WA",
    city: "Seattle",
    county: "King",
    employeeCount: 0,
    multistate: [{ state: "OR", salesUsd: 1000 }],
    activities: [qsbs],
  },
  { ...base, state: "WA", city: "Seattle", county: "King", employeeCount: 0, activities: [request] },
])("shows only explicitly scoped Oregon duties for out-of-state taxpayers %#", (p) => {
  const result = evaluate(p, { asOf });
  expect(found(p).length).toBeGreaterThan(0);
  expect(result.items.filter((i) => i.jurisdiction === "state" && i.state === "OR").every(isNew)).toBe(true);
});
it.each<BusinessProfile>([
  { ...base, employeeCount: 100 },
  { ...base, state: "WA", city: "Seattle", county: "King", activities: ["public-works"] },
  { ...base, state: "WA", city: "Seattle", county: "King", multistate: [{ state: "OR", salesUsd: 900000 }] },
])("does not infer specific Oregon role from ordinary profile facts %#", (p) =>
  expect(found(p)).toHaveLength(0),
);
it("preserves optional PTE stage and large threshold in the two stable existing IDs", () => {
  const p: BusinessProfile = { ...base, entityType: "s_corp", activities: [large] };
  expect(found(p).find((i) => i.id.endsWith("or-pte-e-election"))?.description).toContain(
    "before January 1, 2028",
  );
  expect(found(p).find((i) => i.id.endsWith("or-state-contract-tax-certificate"))?.description).toContain(
    "at least 20%",
  );
  expect(
    found(p, "2026-12-31").find((i) => i.id.endsWith("or-state-contract-tax-certificate"))?.description,
  ).toContain("operative January 1, 2027");
});
