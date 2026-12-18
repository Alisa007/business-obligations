import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { stateInfo } from "../src/data";
import { es } from "../src/locales/es";

const asOf = "2026-12-15";

describe("official state and county references", () => {
  const cases = [
    [stateInfo("NV").entityTaxDetail?.source, "https://tax.nv.gov/tax-types/commerce-tax/"],
    [stateInfo("NV").links.salesTax[0], "https://tax.nv.gov/tax-types/sales-tax-use-tax/"],
    [
      stateInfo("OK").verification.sources[0],
      "https://oklahoma.gov/sos/businesses/business-services/fees.html",
    ],
    [
      stateInfo("OK").links.dba[0],
      "https://oklahoma.gov/sos/businesses/business-services/business-entity-filing.html",
    ],
    [
      stateInfo("WI").verification.sources[0],
      "https://dfi.wi.gov/Pages/BusinessServices/BusinessEntities/Fees.aspx",
    ],
  ] as const;
  it.each(cases)("resolves %s to the specific program page %s", (source, expected) => {
    expect(source).toBe(expected);
  });

  it("links the Orange County fire authority check to the county's jurisdiction directory", () => {
    const p: BusinessProfile = { state: "CA", county: "Orange", city: "Irvine", entityType: "llc" };
    const item = evaluate(p, { asOf }).items.find((row) =>
      row.title.includes("Orange County Fire Authority permits"),
    );
    expect(item?.url).toContain("https://ocsheriff.gov/AHJ-by-city");
    const other = evaluate({ ...p, city: "Anaheim" }, { asOf }).items;
    expect(other.some((row) => row.title === item?.title)).toBe(false);
  });
});

const cortland: BusinessProfile = {
  state: "NY",
  county: "Cortland",
  city: "Cortland",
  entityType: "llc",
  activities: ["short-term-rental"],
};

it("uses a Monday occurrence for Cortland's Sunday quarterly tax date", () => {
  const events = buildCalendar(cortland, { from: "2026-12-20", to: "2026-12-22" }).events.filter((e) =>
    e.title.includes("Cortland County occupancy tax return"),
  );
  expect(events.map((e) => e.date)).toEqual(["2026-12-21"]);
});

it("shows both statutory components of the Cortland late charge", () => {
  const item = evaluate(cortland, { asOf }).items.find((row) =>
    row.title.includes("Cortland County occupancy tax return"),
  );
  expect(item?.penalty).toMatchObject({ basis: "percent", rate: 10, percentPerMonth: 1.5 });
  expect(localizeText(item!.penalty!.note!, es)).toContain("multa del 10");
});

it("carries Florida reemployment to February 1 without moving a weekday-quarter deadline", () => {
  const p: BusinessProfile = {
    state: "FL",
    city: "Miami",
    county: "Miami-Dade",
    entityType: "llc",
    employeeCount: 2,
  };
  const rows = buildCalendar(p, { from: asOf, to: "2027-05-01" }).events.filter(
    (row) => row.itemId === "state.employer:FL#1",
  );
  expect(rows.map((row) => row.date)).toEqual(["2027-02-01", "2027-04-30"]);
  expect(rows.every((row) => row.deadline?.includes("legal holidays"))).toBe(true);
});

it("includes Anderson taxable campgrounds and RV parks but does not assume an assigned period", () => {
  const p: BusinessProfile = { state: "CA", city: "Anderson", county: "Shasta", entityType: "llc" };
  const item = (profile: BusinessProfile) =>
    evaluate(profile, { asOf }).items.find((row) => row.title === "File Anderson’s city lodging tax return");
  for (const activities of [["hotel"], ["campground"], ["rv-park"]] as const) {
    const row = item({ ...p, activities: [...activities] });
    expect(row?.description).toContain("excluded");
    expect(row?.url).toContain(
      "https://cms3.revize.com/revize/andersoncanew/AgendaFinal%206-1-2021.pdf#page=17",
    );
    expect(row?.due).toBeUndefined();
    expect(localizeText(row!.description, es)).toContain("Se excluyen");
  }
  expect(item({ ...p, activities: ["retail"] })).toBeUndefined();
});
