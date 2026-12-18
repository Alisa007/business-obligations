import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, findCity, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-17";
const Arizona = {
  state: "AZ",
  city: "Phoenix",
  county: "Maricopa",
  entityType: "c_corp",
  formationDate: "2023-03-10",
  isFormed: true,
} satisfies BusinessProfile;
const report = (p: BusinessProfile) =>
  evaluate(p, { asOf }).items.find((i) => i.ruleId === "state.annual-report" && i.state === "AZ");

describe("Arizona annual reports", () => {
  it("links to the current Arizona Business Center instructions and does not invent an anniversary filing date", () => {
    const result = report(Arizona);
    expect(result?.url).toEqual([
      "https://azcc.gov/docs/default-source/corps-files/consumer-alerts/abc-tip-sheet.pdf",
    ]);
    expect(result?.frequency).toBe("annual");
    expect(result?.deadline).toMatch(/date assigned by the Arizona Corporation Commission/);
    expect(result?.nextDue).toBeUndefined();
    expect(
      buildCalendar(Arizona, { from: asOf, to: "2028-01-01" }).events.some((e) => e.itemId === result?.id),
    ).toBe(false);
    expect(
      localize(evaluate(Arizona, { asOf }), es).items.find((i) => i.id === result?.id)?.deadline,
    ).toContain("fecha asignada");
  });

  it("shows the nonprofit fee and no monetary penalty without changing for-profit fees or requiring an LLC report", () => {
    const nonprofit = report({ ...Arizona, entityType: "nonprofit" });
    expect(nonprofit?.cost?.amount).toBe(10);
    expect(nonprofit?.description).toContain("$10");
    expect(nonprofit?.penalty).toBeUndefined();
    expect(report(Arizona)?.cost?.amount).toBe(45);
    expect(report(Arizona)?.penalty).toMatchObject({ basis: "per_item", perUnit: 9 });
    expect(report({ ...Arizona, entityType: "llc" })).toBeUndefined();
  });

  it("routes domestic and foreign LLP annual reports to the Secretary of State, with their April deadline", () => {
    const domestic = report({ ...Arizona, entityType: "llp", profession: "other" });
    const foreign = report({
      ...Arizona,
      entityType: "llp",
      profession: "other",
      state: "AZ",
      formationState: "NM",
    });
    for (const item of [domestic, foreign]) {
      expect(item?.authority).toBe("Arizona Secretary of State");
      expect(item?.nextDue).toBe("2027-04-30");
      expect(item?.cost?.amount).toBe(3);
      expect(item?.url).toEqual(["https://azsos.gov/business/partnerships/partnership-forms"]);
    }
  });
});

describe("state registrations use the correct official source path", () => {
  it.each([
    ["AR", "https://www.dfa.arkansas.gov/office/taxes/income-tax-administration/withholding-tax-branch/"],
    ["NM", "https://www.tax.newmexico.gov/businesses/withholding-tax-and-workers-compensation/"],
    ["UT", "https://files.tax.utah.gov/tax/forms/pubs/pub-14.pdf"],
  ])("routes %s employer withholding to the issuing agency's guidance", (state, url) => {
    const p: BusinessProfile = {
      state,
      city: "Sample City",
      county: "Sample",
      entityType: "llc",
      employeeCount: 1,
      annualPayroll: 54_000,
    };
    const items = evaluate(p, { asOf }).items;
    expect(items.find((i) => i.title.startsWith("Register for state income tax withholding"))?.url).toEqual([
      url,
    ]);
  });
  it("routes Arkansas taxable sales to the DFA sales and use tax information", () => {
    const p: BusinessProfile = {
      state: "AR",
      city: "Little Rock",
      county: "Pulaski",
      entityType: "llc",
      sellsTaxableGoods: true,
    };
    expect(evaluate(p, { asOf }).items.find((i) => i.ruleId === "state.sales-tax")?.url).toContain(
      "https://www.dfa.arkansas.gov/office/taxes/excise-tax-administration/sales-use-tax/sales-and-use-tax-faqs/",
    );
  });
});

describe("local food and licensing source repairs", () => {
  it("replaces the dead Scott County paper application with Iowa's current SAFHER filing instructions", () => {
    const p: BusinessProfile = {
      state: "IA",
      county: "Scott",
      city: "Davenport",
      entityType: "llc",
      activities: ["food-service"],
      naics: "722511",
    };
    expect(
      evaluate(p, { asOf }).items.find((i) => i.title.includes("Scott County food establishment"))?.url,
    ).toContain("https://dial.iowa.gov/licenses/food-establishments-hotels/apply-food-license");
  });
  it("cites Fort Wayne's city guide for its no-general-license guidance, not a massage-only application", () => {
    const record = findCity("IN", "Fort Wayne", "Allen");
    expect(record?.note).toContain("does not issue a general business license");
    expect(record?.sourceUrl?.[0]).toContain("/DocumentCenter/View/1380/");
    expect(record?.items[0]?.url).toEqual(record?.sourceUrl);
  });
  it("includes retail grocers that do not prepare food in Winnebago and respects city boundaries", () => {
    const p: BusinessProfile = {
      state: "WI",
      county: "Winnebago",
      city: "Oshkosh",
      entityType: "llc",
      foodService: false,
      naics: "445110",
    };
    const find = (profile: BusinessProfile) =>
      evaluate(profile, { asOf }).items.find((i) => i.title.includes("Winnebago County food establishment"));
    expect(find(p)?.jurisdiction).toBe("county");
    expect(find({ ...p, city: "Menasha" })).toBeUndefined();
    expect(find({ ...p, naics: "541511" })).toBeUndefined();
  });
});
