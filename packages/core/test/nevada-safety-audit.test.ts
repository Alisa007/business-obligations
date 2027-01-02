import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localize, localizeText, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const asOf = "2027-01-02";
const nv: BusinessProfile = {
  state: "NV",
  county: "Clark",
  city: "Las Vegas",
  entityType: "llc",
  isFormed: true,
};
const ca: BusinessProfile = { ...nv, state: "CA", county: "San Francisco", city: "San Francisco" };
const H = "nv-heat-nonclimate-exposed-work",
  C = "nv-heat-climate-controlled-work",
  I = "nv-heat-climate-inadequate-work",
  O = "nv-heat-climate-outage-work";
const result = (p: BusinessProfile, date = asOf) => evaluate(p, { asOf: date });
const all = (p: BusinessProfile, date = asOf) =>
  result(p, date).items.filter((i) => i.ruleId === "nv.safety-checks");
const item = (p: BusinessProfile, key: string, date = asOf) =>
  all(p, date).find((i) => i.id.endsWith(`:${key}`));

describe("Nevada workplace safety and heat coverage", () => {
  it("checks recognized hazards and a safety lead for small covered employers without assuming heat exposure", () => {
    expect(all(nv)).toEqual([]);
    const p = { ...nv, employeeCount: 1, naics: "541511" };
    const g = item(p, "general")!;
    expect(g.description).toContain("assign at least one person");
    expect(g.description).toContain("even to small employers");
    expect(g.description).toContain("recognized heat hazards");
    expect(g.description).toContain("not only outdoor work or a particular air temperature");
    expect(g.description).toContain("household domestic service");
    expect(item(p, "heat-analysis")).toBeUndefined();
    expect(all({ ...ca, employeeCount: 20 })).toEqual([]);
    expect(all({ ...ca, multistate: [{ state: "NV", salesUsd: 2_000_000 }] })).toEqual([]);
  });
  it("uses actual Nevada threshold >10, 60 days after eleventh hire and 90 days after establishment rather than invented dates", () => {
    expect(item({ ...nv, employeeCount: 10 }, "written-program")).toBeUndefined();
    const p = { ...nv, employeeCount: 11 };
    const w = item(p, "written-program")!;
    expect(w.description).toContain("more than 10 employees");
    expect(w.description).toContain("60 days after hiring their eleventh Nevada employee");
    expect(w.description).toContain("within 90 days of establishment");
    expect(w.description).toContain("equivalent program requires Administrator approval");
    expect(w.nextDue).toBeUndefined();
    expect(
      item({ ...ca, employeeCount: 50, multistate: [{ state: "NV", employeeCount: 5 }] }, "written-program"),
    ).toBeUndefined();
    expect(
      item({ ...ca, multistate: [{ state: "NV", employeeCount: 11 }] }, "written-program"),
    ).toBeDefined();
    expect(
      item({ ...nv, employeeCount: 4, activities: ["nv-safety-program-required"] }, "written-program"),
    ).toBeDefined();
  });
  it("requires safety committee at >25, staff-selected union reps and normal paid work", () => {
    expect(item({ ...nv, employeeCount: 25 }, "committee")).toBeUndefined();
    const c = item({ ...nv, employeeCount: 26 }, "committee")!;
    expect(c.description).toContain("more than 25 employees");
    expect(c.description).toContain("employees select their representatives");
    expect(c.description).toContain("usual work compensation");
    expect(c.description).toContain("meeting frequency");
    expect(
      item({ ...nv, employeeCount: 5, activities: ["nv-safety-committee-required"] }, "committee"),
    ).toBeDefined();
  });
  it("requires appropriate training, site-specific temporary-worker instruction and three-year records only for the program scope", () => {
    const t = item({ ...nv, employeeCount: 11 }, "training-records")!;
    expect(t.description).toContain("before assigning work");
    expect(t.description).toContain("If required to maintain a written safety program");
    expect(t.description).toContain("before work at each site or as soon as possible thereafter");
    expect(t.description).toContain("for three years");
    expect(t.description).toContain("available to the Division on request");
  });
  it("separates signed new-worker rights acknowledgment from posters or employment contract", () => {
    const o = item({ ...nv, employeeCount: 1 }, "onboarding")!;
    expect(o.description).toContain("Both employer and employee sign");
    expect(o.description).toContain("personnel file");
    expect(o.description).toContain("Paper and electronic signatures");
    expect(o.description).toContain("SCATS Form IE 0-302");
    expect(o.description).toContain("not part of an employment contract");
    expect(o.frequency).toBe("per_event");
    expect(o.nextDue).toBeUndefined();
  });
  it("scopes the heat analysis to actual nonexempt jobs, task change and majority threshold without a temperature gate", () => {
    const p = { ...nv, employeeCount: 11, activities: [H] };
    const j = item(p, "heat-analysis")!;
    expect(j.description).toContain("before employees first undertake a task");
    expect(j.description).toContain("when the task materially changes");
    expect(j.description).toContain("more than 30 minutes within any 60-minute period, excluding breaks");
    expect(j.description).toContain("before considering access to water, rest or shade");
    expect(j.description).toContain("not a fixed temperature trigger");
    expect(item({ ...nv, employeeCount: 10, activities: [H] }, "heat-analysis")).toBeUndefined();
    expect(item(p, "heat-analysis", "2024-11-14")).toBeUndefined();
    expect(item(p, "heat-analysis", "2024-11-15")).toBeDefined();
    expect(item({ ...nv, employeeCount: 11, naics: "541511" }, "heat-program")).toBeUndefined();
    expect(item({ ...nv, employeeCount: 11, naics: "236220" }, "heat-program")).toBeUndefined();
  });
  it("requires a hazard-specific heat safety plan and designated emergency person only for actual exposure", () => {
    const h = item({ ...nv, employeeCount: 11, activities: [H] }, "heat-program")!;
    expect(h.description).toContain("if the job hazard analysis identifies");
    expect(h.description).toContain("designate an authorized person");
    expect(h.description).toContain("potable water");
    expect(h.description).toContain("rest break for an employee");
    expect(h.description).toContain("loading or unloading a vehicle");
    expect(h.description).toContain("contact emergency medical services when required");
    expect(h.description).toContain("not infer exposure merely from industry or weather");
  });
  it("trains identified heat classifications without inventing annual recurrence", () => {
    const t = item({ ...nv, employeeCount: 11, activities: [H] }, "heat-training")!;
    expect(t.description).toContain("job classifications identified by the heat hazard analysis");
    expect(t.description).toContain("before workers perform their duties");
    expect(t.description).toContain("recommends annual refresher training as best practice");
    expect(t.description).toContain("does not prescribe annual retraining");
    expect(t.nextDue).toBeUndefined();
    const prior = item({ ...nv, employeeCount: 11, activities: [H] }, "heat-training", "2026-05-20")!;
    expect(prior.description).not.toContain("May 2026");
    expect(prior.url.some((u) => u.includes("2026-05-21"))).toBe(false);
    expect(localizeText(prior.description, es)).toContain("no prescribe capacitación anual");
  });
  it("distinguishes effective indoor climate control, inadequacy and outage, including small employer general duty", () => {
    for (const role of [C, I, O]) {
      const p = { ...nv, employeeCount: 20, activities: [role] };
      const h = item(p, "heat-climate")!;
      expect(h.description).toContain("effective indoor climate-controlled environments from sections 5–8");
      expect(h.description).toContain("good-faith effort");
      expect(h.description).toContain("functioning but inadequate system in a kitchen or warehouse");
      expect(h.description).toContain("sections 5–8 are not mandatory in that situation");
      expect(item(p, "heat-analysis")).toBeUndefined();
      expect(item(p, "heat-training")).toBeUndefined();
    }
    expect(item({ ...nv, employeeCount: 5, activities: [I] }, "heat-climate")?.description).toContain(
      "still address recognized hazards",
    );
    expect(item({ ...nv, employeeCount: 20, activities: [C, H] }, "heat-program")).toBeDefined();
  });
  it("reports serious accidents orally under distinct 8/24-hour learning rules including employment crashes", () => {
    const p = { ...nv, employeeCount: 1, activities: ["nv-osha-excluded-work-only"] };
    expect(all(p).map((x) => x.id)).toEqual(["nv.safety-checks:NV:incident"]);
    const x = item({ ...ca, activities: ["nv-serious-workplace-incident"] }, "incident")!;
    expect(x.description).toContain("motor vehicle crash");
    expect(x.description).toContain("within eight hours");
    expect(x.description).toContain("within 24 hours");
    expect(x.description).toContain("reported to any employer agent or employee");
    expect(x.description).toContain("Do not delay reporting");
    expect(x.url).toContain("https://www.dir.nv.gov/osha/report-an-accident-or-fatality/");
    expect(x.nextDue).toBeUndefined();
    expect(all({ ...ca, activities: ["nv-serious-workplace-incident"] })).toHaveLength(1);
  });
  it("keeps Nevada tax, unemployment account and workplace safety roles distinct", () => {
    const taxOnly = { ...ca, activities: ["nv-commerce-tax-filer"] };
    const uiOnly = { ...ca, activities: ["nv-ui-account-open"] };
    const safetyOnly = { ...ca, activities: ["nv-safety-program-required", H] };
    const mixed = {
      ...ca,
      activities: [...taxOnly.activities, ...uiOnly.activities, ...safetyOnly.activities],
    };
    const tax = (p: BusinessProfile) => result(p).items.filter((i) => i.ruleId === "nv.tax-checks");
    const ui = (p: BusinessProfile) => result(p).items.filter((i) => i.ruleId === "nv.ui-checks");
    expect(all(taxOnly)).toEqual([]);
    expect(all(uiOnly)).toEqual([]);
    expect(tax(safetyOnly)).toEqual([]);
    expect(ui(safetyOnly)).toEqual([]);
    expect(all(mixed)).toEqual(all(safetyOnly));
    expect(tax(mixed)).toEqual(tax(taxOnly));
    expect(ui(mixed)).toEqual(ui(uiOnly));
    const calendar = buildCalendar(mixed, { from: asOf, to: "2027-12-31" }).events;
    expect(calendar.some((e) => e.itemId.startsWith("nv.safety-checks:"))).toBe(false);
    expect(calendar.filter((e) => e.itemId.startsWith("nv.tax-checks:")).map((e) => e.date)).toEqual([
      "2027-08-16",
    ]);
    expect(calendar.filter((e) => e.itemId.startsWith("nv.ui-checks:")).map((e) => e.date)).toEqual([
      "2027-02-01",
      "2027-04-30",
      "2027-08-02",
      "2027-11-01",
    ]);
  });
  it("localizes all ten distinct checked rules with no guessed dates or proposed wildfire obligations", () => {
    const p = { ...nv, employeeCount: 26, activities: [H, I] };
    const r = result(p),
      translated = localize(r, es),
      rows = all(p);
    expect(rows).toHaveLength(10);
    for (const x of rows) {
      const y = translated.items.find((i) => i.id === x.id)!;
      expect(y.title).not.toEqual(x.title);
      expect(y.description).not.toEqual(x.description);
      expect(y.reason).not.toEqual(x.reason);
      expect(y.url).toEqual(x.url);
      expect(x.state).toBe("NV");
      expect(x.kind).toBe("prompt");
      expect(x.nextDue).toBeUndefined();
      expect(x.description).not.toContain("AQI");
      expect(x.url.some((u) => u.includes("R070"))).toBe(false);
    }
    expect(localizeText(item(p, "heat-analysis")!.description, es)).toContain("más de 30 minutos");
    const calendar = buildCalendar(p, { from: asOf, to: "2027-12-31" });
    expect(calendar.events.some((x) => x.itemId.startsWith("nv.safety-checks:"))).toBe(false);
    expect(toICS(calendar.events)).not.toContain("heat hazard analysis");
  });
});
