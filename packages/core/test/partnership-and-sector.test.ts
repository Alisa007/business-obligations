import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const p = (state: string, city = "Sample", county = "Sample"): BusinessProfile => ({
  state,
  city,
  county,
  entityType: "llc",
  isFormed: true,
  employeeCount: 2,
});
const asOf = "2026-12-17";
const rows = (profile: BusinessProfile) => evaluate(profile, { asOf }).items;
const item = (profile: BusinessProfile, match: RegExp) => rows(profile).find((v) => match.test(v.title));

it("routes Arizona domestic and foreign partnerships through the SOS and keeps ACC for LLCs", () => {
  const az = { ...p("AZ"), isFormed: false };
  const url = "https://azsos.gov/business/partnerships/partnership-forms";
  const formation = (entityType: BusinessProfile["entityType"]) =>
    rows({ ...az, entityType, profession: entityType === "llp" ? "other" : undefined }).find(
      (i) => i.ruleId === "state.formation",
    );
  const registration = (entityType: BusinessProfile["entityType"]) =>
    rows({
      ...az,
      formationState: "NV",
      entityType,
      isFormed: true,
      profession: entityType === "llp" ? "other" : undefined,
    });
  expect(formation("lp")?.url).toContain(url);
  expect(formation("llp")?.description).toContain("Statement of qualification");
  expect(formation("llc")?.authority).toContain("Corporation Commission");
  const lp = registration("lp");
  const llp = registration("llp");
  expect(lp.find((i) => i.ruleId === "state.foreign-qualification")?.description).toContain("optional");
  expect(lp.some((i) => i.ruleId === "state.registered-agent" && i.state === "AZ")).toBe(false);
  expect(llp.find((i) => i.ruleId === "state.foreign-qualification")?.url).toContain(url);
  expect(llp.find((i) => i.ruleId === "state.registered-agent" && i.state === "AZ")?.url).toContain(url);
  expect(
    rows({ ...az, isFormed: true, entityType: "lp", dissolutionDate: "2027-01-15" }).find(
      (i) => i.ruleId === "dissolution.state-filing",
    )?.url,
  ).toContain(url);
});

it("checks California's separate computer, physician and covered health-care salary tests", () => {
  const wage = item(p("CA"), /salary and duties/);
  expect(wage?.description).toContain("$127,108.34");
  expect(wage?.description).toContain("$111.14");
  expect(wage?.url).toEqual(
    expect.arrayContaining([
      "https://www.dir.ca.gov/oprl/ComputerSoftware.htm",
      "https://www.dir.ca.gov/oprl/Physicians.htm",
    ]),
  );
  expect(localizeText(wage!.description, es)).toContain("médicos y cirujanos");
  const healthcare = item({ ...p("CA"), naics: "621111" }, /health care worker minimum wage/);
  expect(healthcare?.description).toContain("1.5 times");
  expect(healthcare?.description).toContain("twice the statewide minimum");
});

it("keeps Washington contract notices conditional, discloses fixed pay, and checks farm overtime", () => {
  const wa = p("WA");
  const noncompete = item(wa, /noncompetes/);
  expect(noncompete?.description).toContain("October 1, 2027");
  expect(noncompete?.description).toContain("independent contractors");
  expect(item(wa, /job postings/)?.description).toContain("fixed amount");
  expect(item(wa, /driver’s-license/)?.description).toContain("legitimate business purpose");
  expect(item(wa, /agricultural overtime/)).toBeUndefined();
  const agr = { ...wa, naics: "112120" };
  expect(item(agr, /agricultural overtime/)?.description).toContain("over 40");
  expect(
    buildCalendar(agr, { from: asOf, to: "2027-12-31" }).events.some((v) =>
      /noncompetes|agricultural overtime/.test(v.title),
    ),
  ).toBe(false);
});

it("keeps Green Bay location permits and De Pere public-site food truck permits scoped", () => {
  const green = { ...p("WI", "Green Bay", "Brown"), activities: ["sidewalk-vending" as const] };
  const de = { ...p("WI", "De Pere", "Brown"), activities: ["mobile-food" as const] };
  const stands = /direct seller permit/;
  const trucks = /mobile food truck license for public sites/;
  expect(item(green, stands)?.description).toMatch(/location-specific.*farmers market/);
  expect(item({ ...green, activities: [] }, stands)).toBeUndefined();
  expect(item(de, trucks)?.description).toMatch(/public property.*July 1 through June 30/);
  expect(item({ ...de, activities: [], foodService: true }, trucks)).toBeUndefined();
  expect(item({ ...de, inUnincorporatedArea: true }, trucks)).toBeUndefined();
});
