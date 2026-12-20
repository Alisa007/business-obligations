import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const make = (county: string, city: string, patch: Partial<BusinessProfile> = {}): BusinessProfile => ({
  state: "CA",
  county,
  city,
  entityType: "llc",
  isFormed: true,
  inUnincorporatedArea: false,
  ...patch,
});
const plan = (p: BusinessProfile) => evaluate(p, { asOf: "2026-12-19" });
const find = (p: BusinessProfile, text: RegExp) => plan(p).items.find((i) => text.test(i.description ?? ""));

it.each([
  ["Del Norte", "Crescent City", /North Coast Unified Air District/],
  ["Humboldt", "Eureka", /North Coast Unified Air District/],
  ["Inyo", "Bishop", /Great Basin’s Authority/],
  ["Monterey", "Salinas", /Monterey Bay’s Rule 200/],
  ["Sacramento", "Sacramento", /Sac Metro Air District’s Rule 201/],
  ["Sutter", "Yuba City", /Apply to Feather River/],
  ["Yuba", "Marysville", /Apply to Feather River/],
  ["Los Angeles", "Lancaster", /Antelope Valley AQMD covers the northern desert/],
  ["Los Angeles", "Los Angeles", /South Coast AQMD covers the rest/],
  ["San Francisco", "San Francisco", /Check Bay Area Air District approval/],
] as const)("gives %s / %s a direct air district path without a made-up deadline", (county, city, detail) => {
  const p = make(county, city, { naics: "811121" });
  const item = find(p, detail);
  expect(item?.url?.length).toBeGreaterThan(0);
  expect(item?.nextDue).toBeUndefined();
  expect(localize(plan(p), es).items.find((i) => i.id === item?.id)?.description).not.toBe(item?.description);
  expect(
    buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events.some((e) => e.title === item?.title),
  ).toBe(false);
});

it("finds commercial device registration even for a non-retail business and keeps the fee annual", () => {
  const text = /Register regulated commercial scales/;
  expect(find(make("San Francisco", "San Francisco", { naics: "811121" }), text)).toBeUndefined();
  const p = make("San Francisco", "San Francisco", { naics: "811121", activities: ["commercial-scale"] });
  expect(find(p, text)?.description).toContain("annual fees");
  expect(find(p, text)?.nextDue).toBeUndefined();
});

it("separates department permits from business licenses, and resolves Contra Costa fire by project address", () => {
  expect(
    find(make("San Francisco", "San Francisco"), /operational or temporary permit application/)?.authority,
  ).toBe("San Francisco Fire Department");
  const item = find(make("Contra Costa", "Concord"), /not all of Contra Costa County/);
  expect(item?.authority).toBe("Fire authority serving the project address");
  expect(item?.url).toContain("https://www.contracosta.ca.gov/9984/City-and-Agency-Directory");
});
