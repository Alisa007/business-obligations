import { readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { evaluate, type BusinessProfile } from "../src";

const places: Record<string, [county: string, city: string]> = {
  AL: ["Jefferson", "Birmingham"],
  AZ: ["Maricopa", "Phoenix"],
  FL: ["Orange", "Orlando"],
  MS: ["Hinds", "Jackson"],
  NC: ["Wake", "Raleigh"],
  SC: ["Richland", "Columbia"],
  TN: ["Davidson", "Nashville"],
  UT: ["Salt Lake", "Salt Lake City"],
};
const employer = (state: string, employeeCount: number): BusinessProfile => {
  const [county, city] = places[state]!;
  return { state, county, city, entityType: "llc", isFormed: true, employeeCount };
};

it.each([
  ["AL", "https://alaleg.gov/code-of-alabama?section=31-13-15"],
  ["AZ", "https://www.azleg.gov/ars/23/00214.htm"],
  [
    "FL",
    "https://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0400-0499/0448/Sections/0448.095.html",
  ],
  ["MS", "https://billstatus.ls.state.ms.us/documents/2008/html/SB/2900-2999/SB2988SG.htm"],
  ["NC", "https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/BySection/Chapter_64/GS_64-26.html"],
  ["SC", "https://www.scstatehouse.gov/code/t41c008.php"],
  [
    "TN",
    "https://www.tn.gov/workforce/employers/staffing-redirect/hiring-regulations/employment-verification.html",
  ],
  ["UT", "https://le.utah.gov/xcode/Title13/Chapter47/13-47-S201.html"],
])("cites the state's own source for E-Verify in %s", (state, url) => {
  const item = evaluate(employer(state, 200), { asOf: "2026-12-17" }).items.find((i) =>
    i.title.includes("E-Verify"),
  );
  expect(item?.url).toEqual([url]);
});

it("says Utah's E-Verify duty starts at 150 employees", () => {
  const find = (count: number) =>
    evaluate(employer("UT", count), { asOf: "2026-12-17" }).items.find((i) => i.title.includes("E-Verify"));
  expect(find(149)).toBeUndefined();
  expect(find(150)?.description).toContain("150 or more employees");
});

it.each([
  ["MI", "Calhoun", "Battle Creek", "Calhoun County food service license", 115, 1186],
  ["MI", "Jackson", "Jackson", "Jackson County food service license", 154, 1031],
  ["OH", "Morrow", "Mount Gilead", "Morrow County food license", 296.96, 804.52],
])("shows the current published food license fees for %s / %s", (state, county, city, title, min, max) => {
  const profile: BusinessProfile = {
    state,
    county,
    city,
    entityType: "llc",
    isFormed: true,
    activities: ["food-service"],
  };
  const item = evaluate(profile, { asOf: "2026-12-17" }).items.find((i) => i.title.includes(title));
  expect(item?.cost).toMatchObject({ min, max });
});

it("no longer lists addresses that stopped loading", () => {
  const registries = ["data/sources", "data/state-sources"]
    .flatMap((dir) => readdirSync(dir).map((file) => readFileSync(`${dir}/${file}`, "utf8")))
    .join("\n");
  for (const dead of [
    "e-verify.gov/about-e-verify/e-verify-mandates",
    "//publichealth.lacounty.gov/",
    "palmdesert.hdlgov.com/Apply",
    "files.monterey.gov/Document%20Center",
    "mcdonoughcountyhealth.com",
    "shastacounty.gov/media/52426",
    "evansvillegov.org/city/topic",
    "akronohio.gov/cms/INCOMETAX",
    "co.clinton.oh.us/",
    'www.vermont.gov/business"',
  ]) {
    expect(registries).not.toContain(dead);
  }
});
