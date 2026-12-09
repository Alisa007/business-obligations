import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";

const base: BusinessProfile = {
  entityType: "llc",
  city: "Billings",
  county: "Yellowstone",
  state: "MT",
};
const date = "2026-12-09";
const items = (profile: Partial<BusinessProfile> = {}, asOf = date) =>
  evaluate({ ...base, ...profile }, { asOf }).items;
const lodging = { activities: ["short_term_rental"] };
const dueFor = (title: string, profile: Partial<BusinessProfile>) =>
  items(profile).find((item) => item.title === title);

describe("Montana — filing and payroll corrections", () => {
  it("distinguishes the five-year LP and LLP renewals from the April corporate annual report", () => {
    for (const [entityType, fee] of [
      ["lp", 15],
      ["llp", 20],
    ] as const) {
      const item = items({ entityType, ...(entityType === "llp" ? { profession: "other" } : {}) }).find(
        (item) => item.ruleId === "state.annual-report",
      );
      expect(item).toMatchObject({ frequency: "every_five_years", cost: { amount: fee } });
      expect(item?.deadline).toContain("90 days before");
      expect(item?.nextDue).toBeUndefined();
      expect(item?.penalty?.amount).not.toBe(35);
    }
    expect(items().find((item) => item.ruleId === "state.annual-report")).toMatchObject({
      frequency: "annual",
      nextDue: "2027-04-15",
    });
  });

  it("keeps the 2026 taxable wage base until the 2027 effective date", () => {
    const taxText = (asOf: string) =>
      items({ employeeCount: 3 }, asOf).find((item) =>
        item.title.startsWith("File wage reports and pay unemployment insurance contributions"),
      )?.description;
    expect(taxText("2026-12-31")).toContain("$47,300 of each employee's wages (2026)");
    expect(taxText("2027-01-01")).toContain("$49,600 of each employee's wages (2027)");
  });

  it("adds renewal for Montana assumed names without guessing the registration date", () => {
    const title = "Renew your Montana assumed business name";
    expect(dueFor(title, { usesTradeName: true })).toMatchObject({
      frequency: "every_five_years",
      cost: { amount: 20 },
    });
    expect(dueFor(title, { usesTradeName: true })?.nextDue).toBeUndefined();
    expect(dueFor(title, {})).toBeUndefined();
  });

  it("routes Montana equipment reporting to the state and respects the threshold", () => {
    const title = "File Montana business equipment personal property reporting";
    const below = { businessPropertyValueUsd: 999_999 };
    expect(dueFor(title, below)).toBeUndefined();
    expect(dueFor("Check whether Montana requests a business equipment report", below)?.kind).toBe("prompt");
    const at = { businessPropertyValueUsd: 1_000_000 };
    expect(dueFor(title, at)).toMatchObject({
      jurisdiction: "state",
      authority: "Montana Department of Revenue",
      nextDue: "2027-02-15",
    });
    expect(dueFor(title, { ...at, multistate: [{ state: "WY", hasProperty: true }] })).toBeUndefined();
    expect(
      buildCalendar({ ...base, ...at }, { from: "2027-01-01", to: "2027-03-01" }).events.find(
        (event) => event.title === title,
      )?.date,
    ).toBe("2027-02-15");
  });
});

describe("Montana — lodging licenses and district scope", () => {
  for (const [city, county, title, clue] of [
    ["Billings", "Yellowstone", "Obtain a Billings short-term rental permit", "30 calendar days"],
    ["Missoula", "Missoula", "Check and renew Missoula tourist-home registration if required", "Type 3"],
    ["Bozeman", "Gallatin", "Check Bozeman short-term rental eligibility and registration", "legacy status"],
  ] as const) {
    it(`shows the distinct ${city} rule only for explicit short-term rental activities`, () => {
      expect(dueFor(title, { city, county, ...lodging })?.description).toContain(clue);
      expect(dueFor(title, { city, county })).toBeUndefined();
      expect(dueFor(title, { city, county, ...lodging })?.nextDue).toBeUndefined();
    });
  }

  it("adds a public accommodation license separately from lodging tax", () => {
    expect(dueFor("Obtain and renew a Montana public accommodation license", lodging)?.category).toBe(
      "license",
    );
    expect(dueFor("Register for a Montana lodging seller permit", lodging)).toBeDefined();
    expect(dueFor("Obtain and renew a Montana public accommodation license", {})).toBeUndefined();
    expect(
      dueFor("Obtain and renew a Montana public accommodation license", {
        ...lodging,
        state: "WY",
        city: "Cheyenne",
        county: "Laramie",
        multistate: [{ state: "MT", employeeCount: 1 }],
      }),
    ).toBeUndefined();
  });

  it("shows a boundary check for Big Sky without assigning the district tax to all of Gallatin County", () => {
    const title = "Check Big Sky Resort Area District tax and reporting";
    for (const county of ["Gallatin", "Madison"]) {
      const item = dueFor(title, { city: "Big Sky", county, ...lodging });
      expect(item?.kind).toBe("prompt");
      expect(item?.description).toContain("4%");
      expect(item?.nextDue).toBeUndefined();
    }
    expect(dueFor(title, { city: "Bozeman", county: "Gallatin", ...lodging })).toBeUndefined();
  });
});

it("uses Jefferson Parish in the Louisiana label and guidance while preserving the canonical geography", () => {
  const profile = { state: "LA", city: "Metairie", county: "Jefferson Parish", zip: "70001" };
  const parishItems = items(profile);
  const report = parishItems.find(
    (item) => item.title === "File Jefferson Parish business personal property return",
  );
  expect(report?.authority).toBe("Jefferson Parish Assessor");
  expect(report?.reason).toContain("Jefferson Parish, LA");
  expect(JSON.stringify(parishItems)).not.toContain("Jefferson Parish County");
  expect(evaluate({ ...base, ...profile }, { asOf: date }).profile.county).toBe("Jefferson Parish");
});
