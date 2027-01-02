import { buildCalendar, evaluate, localize, planLaunch, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import employerRows from "../data/employers/OR.json";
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
const prefixes = [
  "restoration",
  "insurance",
  "replacement",
  "topup",
  "coordination",
  "retaliation",
  "poster",
  "notice",
  "privacy",
  "fitness",
];
const found = (p: BusinessProfile, date = asOf) =>
  evaluate(p, { asOf: date }).items.filter((i) => i.id.includes("state.employer-mandates:OR:or.paid-leave-"));
const seeds = employerRows.filter((r) => r.id.startsWith("paid-leave-"));
const en = enMessages as Record<string, string>;
const español = esMessages as Record<string, { text: string; of: string }>;

it.each(prefixes)("matches the complete bilingual %s operation and sources", (k) => {
  const result = evaluate(base, { asOf });
  const local = localize(result, es);
  const i = found(base).find((x) => x.id.endsWith("paid-leave-" + k));
  const seed = seeds.find((x) => x.id === "paid-leave-" + k);
  expect(i?.title).toBe(seed?.title);
  expect(i?.description).toBe(seed?.description);
  expect(i?.description).toBe(en["or-paid-leave-operations-" + k + "-description"]);
  expect(i?.url).toContain("https://www.oregonlegislature.gov/bills_laws/ors/ors657B.html");
  expect(i?.url?.length).toBeGreaterThanOrEqual(2);
  expect(i?.kind).toBe("prompt");
  expect(i?.verificationLevel).toBe("requirement");
  expect(i?.frequency).toBe("ongoing");
  expect(i?.nextDue).toBeUndefined();
  const localized = local.items.find((x) => x.id === i?.id);
  expect(localized?.title).toBe(español["or-paid-leave-operations-" + k + "-title"]?.text);
  expect(localized?.description).toBe(español["or-paid-leave-operations-" + k + "-description"]?.text);
  expect(localized?.url).toEqual(i?.url);
});

it.each([1, 24, 25, 100])(
  "does not exclude %i Oregon employees or infer an exact legal average",
  (employeeCount) => {
    expect(found({ ...base, employeeCount })).toHaveLength(10);
    expect(
      found({ ...base, employeeCount }).find((i) => i.id.endsWith("-restoration"))?.description,
    ).toContain("averaging fewer than 25 employees");
  },
);

it.each<BusinessProfile>([
  { ...base, employeeCount: 0 },
  { ...base, state: "WA", city: "Seattle", county: "King" },
  {
    ...base,
    state: "WA",
    city: "Seattle",
    county: "King",
    multistate: [{ state: "OR", salesUsd: 100_000 }],
  },
  { ...base, employeeCount: 0, multistate: [{ state: "WA", employeeCount: 5 }] },
])("does not assign Oregon employer duties to the unrelated profile %#", (p) => {
  expect(found(p)).toHaveLength(0);
});

it.each<BusinessProfile>([
  {
    ...base,
    state: "WA",
    city: "Seattle",
    county: "King",
    employeeCount: 0,
    multistate: [{ state: "OR", employeeCount: 1 }],
  },
  { ...base, employeeCount: 1, multistate: [{ state: "CA", employeeCount: 24 }] },
  { ...base, city: "Salem", county: "Marion" },
])("applies Oregon employer operations once, also for remote Oregon staff %#", (p) => {
  expect(found(p)).toHaveLength(10);
  expect(new Set(found(p).map((i) => i.id)).size).toBe(10);
  const calendar = buildCalendar(p, { from: asOf, to: "2027-12-31" });
  expect(calendar.events.filter((i) => i.itemId.includes("or.paid-leave-"))).toHaveLength(0);
  expect(toICS(calendar.events)).not.toContain("Oregon Paid Leave job restoration");
  const plan = planLaunch(p, { startDate: asOf });
  expect(
    plan.result.items.filter((i) => i.id.includes("state.employer-mandates:OR:or.paid-leave-")),
  ).toHaveLength(10);
});

it("preserves the separate existing contribution filing and protected sick-time card", () => {
  const result = evaluate(base, { asOf });
  expect(result.items.filter((i) => i.title === "Paid Leave Oregon contributions")).toHaveLength(1);
  expect(result.items.some((i) => i.title === "Provide Oregon protected sick time")).toBe(true);
  expect(found(base, "2026-10-12")).toHaveLength(10);
  expect(found(base).find((i) => i.id.endsWith("-notice"))?.description).toContain("OED recommends");
  expect(found(base).find((i) => i.id.endsWith("-restoration"))?.description).toContain(
    "reached during leave",
  );
});

it("does not treat independently affirmed Oregon tax, lodging, construction or final payroll duties as Oregon staff", () => {
  const outside: BusinessProfile = {
    ...base,
    state: "TX",
    city: "Austin",
    county: "Travis",
    employeeCount: 5,
    activities: [
      "or-state-contract-large-provider",
      "or-transient-lodging-intermediary",
      "or-construction-labor-user",
      "or-2026-or-wr-filer",
      "or-payroll-ceased",
    ],
  };
  expect(found(outside)).toHaveLength(0);
  expect(evaluate(outside, { asOf }).items.some((i) => i.id.startsWith("state.oregon-payroll-audit:"))).toBe(
    true,
  );
  expect(found({ ...outside, multistate: [{ state: "OR", employeeCount: 1 }] })).toHaveLength(10);
});
