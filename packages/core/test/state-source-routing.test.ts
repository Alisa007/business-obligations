import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { stateInfo } from "../src/data";
import { es } from "../src/locales/es";

const asOf = "2026-12-17";
const employer = (state: string): BusinessProfile => ({
  state,
  city: "Sample City",
  county: "Sample",
  entityType: "llc",
  employeeCount: 10,
  isFormed: true,
  annualPayroll: 250_000,
});

it.each([
  ["AZ", "https://des.az.gov/content/applying-unemployment-insurance-tax-account-number"],
  ["AR", "https://reemployment.arkansas.gov/employer-services/register-for-a-tax21-employer-account/"],
  ["KY", "https://ui.ky.gov/Redesign/ResourcePages/KUIPEmployerTPAResources.aspx"],
  ["OH", "https://thesource.jfs.ohio.gov/employer.html"],
])("uses the current %s employer registration route", (state, url) => {
  const item = evaluate(employer(state), { asOf }).items.find((i) =>
    i.title.startsWith("Register for unemployment insurance"),
  );
  expect(item?.url).toEqual([url]);
});

it("distinguishes Arizona's 2027 operating-fund allocation from an extra tax", () => {
  const profile = employer("AZ");
  const item = evaluate(profile, { asOf }).items.find((i) => i.formId === "UC-018");
  expect(item?.description).toContain("For 2027 quarters, experience-rated employers allocate 3.15%");
  expect(item?.description).toContain("not an extra charge; exclude that share from Form 940 credit");
  expect(item?.url).toContain(
    "https://des.az.gov/services/employment/unemployment-employer/unemployment-insurance-operating-fund",
  );
  expect(localizeText(item!.description, es)).toContain("Para los trimestres de 2027");
  const events = buildCalendar(profile, { from: "2027-01-31", to: "2027-02-01" }).events;
  expect(events.filter((e) => e.itemId === item?.id).map((e) => e.date)).toEqual(["2027-02-01"]);
});

it("uses separate Ohio reference pages for withholding, sales licensing, and CAT", () => {
  const ohio = stateInfo("OH");
  const guide =
    "https://dam.assets.ohio.gov/image/upload/tax.ohio.gov/documents/Small_Business_Tax_Guide_2026.pdf";
  expect(ohio.links.withholding).toEqual([`${guide}#page=6`]);
  expect(ohio.links.salesTax).toEqual([`${guide}#page=14`]);
  expect(ohio.revenue.url).toEqual([`${guide}#page=21`]);
  expect(ohio.labor.url).toEqual(["https://thesource.jfs.ohio.gov/employer.html"]);
});

it("links both Ohio minimum wage notices and distinguishes the municipal filing routes", () => {
  const ohio = stateInfo("OH");
  expect(ohio.links.laborPosters).toEqual([
    "https://dam.assets.ohio.gov/image/upload/com.ohio.gov/DICO/WageAndHour/2026_Minumum_Wage_Poster.pdf",
    "https://dam.assets.ohio.gov/image/upload/com.ohio.gov/DICO/WageAndHour/2027_Minumum_Wage_Poster.pdf",
  ]);
  const items = evaluate(employer("OH"), { asOf }).items;
  const local = items.find((i) => i.title.startsWith("Municipal income tax registration"));
  expect(local?.url).toEqual(["https://content.govdelivery.com/accounts/OHTAX/bulletins/430c665"]);
  expect(local?.description).toContain("elect centralized filing through OH|TAX eServices");
  expect(local?.description).toContain("municipal payroll withholding with the local administrator");
});

it("uses the Nevada Treasurer's current NEST page without changing the six-person threshold", () => {
  const profile = employer("NV");
  const get = (employeeCount: number) =>
    evaluate({ ...profile, employeeCount }, { asOf }).items.find((i) =>
      i.title.includes("Nevada Employee Savings Trust"),
    );
  expect(get(5)).toBeUndefined();
  expect(get(6)?.url).toEqual(["https://www.nevadatreasurer.gov/NEST/"]);
});

it("sends Winnebago County construction businesses to the zoning jurisdiction FAQ", () => {
  const profile: BusinessProfile = {
    ...employer("WI"),
    county: "Winnebago",
    city: "Oshkosh",
    naics: "236220",
    inUnincorporatedArea: true,
  };
  const zoning = evaluate(profile, { asOf }).items.find((i) =>
    i.title.startsWith("Obtain a Winnebago County zoning"),
  );
  expect(zoning?.url).toEqual(["https://www.winnebagocountywi.gov/m/faq?cat=32"]);
});
