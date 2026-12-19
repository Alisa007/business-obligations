import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const p = (
  county: string,
  city: string,
  inside: boolean,
  patch: Partial<BusinessProfile> = {},
): BusinessProfile => ({
  state: "CA",
  county,
  city,
  entityType: "llc",
  isFormed: true,
  inUnincorporatedArea: !inside,
  ...patch,
});
const plan = (input: BusinessProfile) => evaluate(input, { asOf: "2026-12-19" });
const find = (input: BusinessProfile, search: RegExp) =>
  plan(input).items.find((x) => search.test(x.description ?? ""));

it.each([
  ["Alameda", "Hayward", /verify the address before applying/i],
  ["Kings", "Avenal", /Kings County’s permit center/],
  ["Sacramento", "Sacramento", /including tenant improvements/],
  ["Ventura", "Ventura", /checks required clearances/],
] as const)(
  "scopes %s building review to outside the city, even for non-construction businesses",
  (county, city, marker) => {
    const project = { activities: ["tenant-improvement"] } satisfies Partial<BusinessProfile>;
    expect(find(p(county, city, false, project), marker)?.jurisdiction).toBe("county");
    expect(find(p(county, city, true, project), marker)).toBeUndefined();
  },
);
it("routes the five contract cities to Contra Costa for building, but not for planning", () => {
  const project = { activities: ["tenant-improvement"] } satisfies Partial<BusinessProfile>;
  const marker = /municipalities handle their own planning/;
  for (const city of ["Clayton", "Hercules", "Lafayette", "Moraga", "Orinda"]) {
    expect(find(p("Contra Costa", city, true, project), marker)?.jurisdiction).toBe("county");
  }
  expect(find(p("Contra Costa", "Concord", true, project), marker)).toBeUndefined();
  expect(find(p("Contra Costa", "Concord", false, project), marker)).toBeDefined();
});
it.each([
  ["Nevada", "Truckee", /Check Northern Sierra/],
  ["Plumas", "Portola", /Check Northern Sierra/],
  ["Sierra", "Loyalton", /Check Northern Sierra/],
  ["Riverside", "Blythe", /Mojave Desert AQMD/],
  ["San Bernardino", "Barstow", /Mojave Desert AQMD/],
  ["Solano", "Benicia", /Bay Area AQMD covers western Solano/],
  ["Tuolumne", "Sonora", /county Air District permit for covered stationary/],
] as const)(
  "routes %s air permitting to primary guidance, including incorporated sites",
  (county, city, marker) => {
    const input = p(county, city, true, { naics: "811121" });
    const found = find(input, marker);
    expect(found?.url?.length).toBeGreaterThan(0);
    expect(localize(plan(input), es).items.find((x) => x.id === found?.id)?.description).not.toBe(
      found?.description,
    );
    expect(
      buildCalendar(input, { from: "2027-01-01", to: "2027-12-31" }).events.some(
        (e) => e.title === found?.title,
      ),
    ).toBe(false);
  },
);
it("shows San Francisco Planning for city businesses, not a nonexistent unincorporated area", () => {
  const found = find(
    p("San Francisco", "San Francisco", true),
    /San Francisco Planning before signing a lease/,
  );
  expect(found?.authority).toBe("San Francisco Planning");
});
