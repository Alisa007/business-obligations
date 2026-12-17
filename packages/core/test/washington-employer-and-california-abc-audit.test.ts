import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, planLaunch, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const asOf = "2027-01-02";
const options = { asOf };
const wa = { state: "WA", county: "Spokane", city: "Spokane", entityType: "llc", employeeCount: 30 } as const;
const ca = { state: "CA", county: "Alameda", city: "Berkeley", entityType: "llc" } as const;
const find = (p: BusinessProfile, title: RegExp) =>
  evaluate(p, options).items.find((i) => title.test(i.title));

it("requires California ABC only for relevant signals and emits one state license", () => {
  const items = (p: BusinessProfile) =>
    evaluate(p, options).items.filter(
      (i) => i.jurisdiction === "state" && /ABC alcohol|state alcohol/.test(i.title),
    );
  expect(items({ ...ca, naics: "722511", activities: ["food-service"] })).toHaveLength(0);
  expect(items({ ...ca, naics: "312111" })).toHaveLength(0);
  expect(items({ ...ca, naics: "721110", activities: ["serve-alcohol"] })).toHaveLength(1);
  expect(items({ ...ca, activities: ["sell-alcohol"] })).toHaveLength(1);
  expect(items({ ...ca, naics: "445320" })).toHaveLength(1);
  const restaurant: BusinessProfile = {
    ...ca,
    naics: "722511",
    activities: ["food-service", "serve-alcohol"],
  };
  expect(items(restaurant)[0]?.processingDays).toBe(90);
  expect(
    planLaunch(restaurant, { startDate: asOf }).steps.filter((s) => s.item.title.includes("ABC alcohol")),
  ).toHaveLength(1);
});

it("distinguishes Tukwila and SeaTac wage coverage from a citywide rule", () => {
  const t = { ...wa, county: "King", city: "Tukwila" } as const;
  const s = { ...wa, county: "King", city: "SeaTac", naics: "721110" } as const;
  expect(find(t, /Tukwila minimum wage/)?.description).toContain("$22.45");
  expect(find(s, /SeaTac hospitality/)?.description).toMatch(/\$21\.47.*100 rooms and 30 workers/);
  expect(find({ ...s, inUnincorporatedArea: true }, /SeaTac hospitality/)).toBeUndefined();
  expect(
    buildCalendar(t, { from: asOf, to: "2027-12-31" }).events.some((e) =>
      e.title.includes("Tukwila minimum wage"),
    ),
  ).toBe(false);
});

it("states the Washington statewide floor and overtime test without invented dates", () => {
  expect(find(wa, /applicable Washington minimum wage/)?.description).toContain("$17.73");
  expect(find(wa, /Washington overtime exemptions/)?.description).toMatch(/\$1,595\.70.*\$1,773/);
  expect(find(wa, /Washington overtime exemptions/)?.nextDue).toBeUndefined();
  expect(
    localize(evaluate(wa, options), es).items.some(
      (i) => i.title.includes("salario mínimo aplicable de Washington") && i.description.includes("$17.73"),
    ),
  ).toBe(true);
});

it("gives Washington Paid Leave dates and preserves the separate job-protection threshold", () => {
  const entry = find(wa, /Washington Paid Family and Medical Leave and WA Cares/);
  expect(entry?.description).toMatch(/1\.20%.*\$192,300.*under 50.*0\.58%/);
  const events = buildCalendar(wa, { from: asOf, to: "2027-12-31" }).events.filter((e) =>
    e.title.includes("Washington Paid Family and Medical Leave and WA Cares"),
  );
  expect(events.map((e) => e.date)).toEqual(["2027-02-01", "2027-04-30", "2027-08-02", "2027-11-01"]);
  expect(toICS(events)).toContain("DTSTART;VALUE=DATE:20270201");
  expect(find(wa, /Washington Paid Leave job protection/)?.description).toMatch(/at least 15.*180 days/);
});

it("finds Washington job pay disclosures and sick-leave accrual", () => {
  expect(find(wa, /Disclose pay in Washington job postings/)?.description).toContain("benefits");
  expect(find(wa, /Provide paid sick leave \(Washington\)/)?.description).toMatch(
    /one hour.*40 hours.*up to 40 hours/,
  );
});

it("does not use global receipts as Tukwila receipts or shift 2028 rates into 2027", () => {
  const item = find(
    { ...wa, county: "King", city: "Tukwila", annualRevenue: 900000 },
    /Tukwila licensing and city B&O/,
  );
  expect(item?.description).toMatch(/Through 2027.*\$750,000.*0\.05%.*0\.085%.*2028/);
  expect(item?.kind).toBe("prompt");
  expect(item?.nextDue).toBeUndefined();
});
