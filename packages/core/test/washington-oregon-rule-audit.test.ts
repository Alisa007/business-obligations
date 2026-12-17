import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-17";
const profile = (state: string, naics?: string): BusinessProfile => ({
  state,
  city: state === "WA" ? "Seattle" : "Portland",
  county: state === "WA" ? "King" : "Multnomah",
  entityType: "llc",
  isFormed: true,
  employeeCount: 3,
  naics,
});
const get = (p: BusinessProfile, title: RegExp) =>
  evaluate(p, { asOf }).items.find((i) => title.test(i.title));

it.each([
  ["WA", "532111", /rental car tax/, "9.9%"],
  ["WA", "721110", /lodging tax location codes/, "5220"],
  ["WA", "311111", /B&O tax classification/, "0.484% to 0.5%"],
  ["WA", "445110", /B&O tax classification/, "retailing B&O rises from 0.471% to 0.5%"],
  ["WA", "459110", /B&O tax classification/, "retailing B&O rises from 0.471% to 0.5%"],
  ["WA", "541511", /retail sales tax on services/, "July 2026"],
  ["WA", undefined, /unclaimed property holder/, "60–180"],
  ["OR", "236220", /construction labor contractor licensing/, "January 1, 2027"],
  ["OR", "621610", /home care wage and overtime/, "third-party"],
  ["OR", undefined, /earnings and deductions to new hires/, "January 1"],
  ["OR", undefined, /Oregon protected sick time/, "unpaid protected time"],
] as const)("links a verified %s duty for %s", (state, naics, title, detail) => {
  const i = get(profile(state, naics), title);
  expect(i?.description).toContain(detail);
  expect(i?.url?.length).toBeGreaterThan(0);
  expect(localizeText(i!.description, es)).not.toBe(i?.description);
});

it("keeps Seattle's local fees distinct from state B&O", () => {
  const i = get(profile("WA"), /Seattle business license tax certificate/);
  expect(i?.cost?.note).toContain("$3,355");
  expect(get(profile("WA"), /B&O tax classification/)).toBeUndefined();
});

it("does not calendar a conditional rate or scope check", () => {
  const p = profile("WA", "721110");
  const lodging = get(p, /lodging tax location codes/);
  expect(lodging?.nextDue).toBeUndefined();
  expect(
    buildCalendar(p, { from: asOf, to: "2027-12-31" }).events.some((e) => e.itemId === lodging?.id),
  ).toBe(false);
  expect(get(profile("OR", "541511"), /home care wage and overtime/)).toBeUndefined();
});

it("keeps the Washington insurer report in April and other holder reports in October", () => {
  const dates = (naics: string) =>
    buildCalendar(profile("WA", naics), { from: "2027-01-01", to: "2027-12-31" })
      .events.filter((e) => e.title.includes("unclaimed property holder"))
      .map((e) => e.date);
  expect(dates("524113")).toEqual(["2027-04-30"]);
  expect(dates("541511")).toEqual(["2027-10-31"]);
});

it("checks construction labor suppliers even when an Oregon contractor has no direct staff", () => {
  expect(
    get({ ...profile("OR", "236220"), employeeCount: 0 }, /construction labor contractor licensing/)?.url,
  ).toBeDefined();
});
