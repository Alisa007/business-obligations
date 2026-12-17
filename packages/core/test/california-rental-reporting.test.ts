import { describe, expect, it } from "vitest";
import { CITIES } from "../src/data/cities";
import { evaluate, type BusinessProfile } from "../src";
import { localize } from "../src/i18n";
import { es } from "../src/locales/es";

const cities = CITIES.CA!;
const opts = { asOf: "2026-12-09" };
const base = (city: string, county: string, more: Partial<BusinessProfile> = {}): BusinessProfile => ({
  entityType: "sole_proprietorship",
  state: "CA",
  city,
  county,
  ...more,
});
const host = { activities: ["home-sharing"] };
const hotel = { naics: "721110" };
const landlord = { naics: "531110" };
const run = (p: BusinessProfile) => evaluate(p, opts);
const titles = new Map(cities.flatMap((c) => c.items.map((item) => [item.id, item.title])));
const find = (p: BusinessProfile, id: string) => {
  const title = titles.get(id);
  if (!title) {
    throw new Error(`Missing audited city rule ${id}`);
  }
  return run(p).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
};

describe("California city landlord and lodging rules", () => {
  it("requires a quarterly stay report only once the SF host certificate has been approved", () => {
    const id = "sf.certified-host-quarterly-stay-report";
    const item = find(base("San Francisco", "San Francisco", host), id);
    expect(item).toMatchObject({ kind: "prompt", jurisdiction: "city" });
    expect(item?.description).toContain("January, April, July and October");
    expect(item?.description).toContain("even when there were no stays");
    expect(item?.description).toContain("still pending, do not file yet");
    expect(item?.nextDue).toBeUndefined();
    expect(find(base("San Francisco", "San Francisco", hotel), id)).toBeUndefined();
    expect(find(base("Oakland", "Alameda", host), id)).toBeUndefined();
  });

  it("distinguishes SF monthly lodging tax from annual direct-host tax without ending the stay-report obligation", () => {
    const id = "sf.transient-occupancy-tax-filings";
    const path = base("San Francisco", "San Francisco", host);
    const item = find(path, id);
    expect(item?.description).toContain("last day of the next month");
    expect(item?.description).toContain("annually by January 31");
    expect(item?.description).toContain("qualified website companies");
    expect(item?.description).toContain("do not remove the separate quarterly report");
    expect(find({ ...path, ...hotel, activities: [] }, id)).toBeDefined();
    expect(find(base("San Francisco", "San Francisco", landlord), id)).toBeUndefined();
  });

  it("does not give SF Housing Inventory to a hotel just because it rents rooms", () => {
    const id = "sf.rent-board-housing-inventory";
    const item = find(base("San Francisco", "San Francisco", landlord), id);
    expect(item?.description).toContain("annually by March 1");
    expect(item?.description).toContain("banked rent increase");
    expect(find(base("San Francisco", "San Francisco", hotel), id)).toBeUndefined();
  });

  it("limits Berkeley host certification to short-term activity and translates the card", () => {
    const id = "berkeley.short-term-rental-host-registration";
    const p = base("Berkeley", "Alameda", host);
    expect(find(p, id)?.description).toContain("90-day calendar-year limit");
    expect(find(p, id)?.description).toContain("2% enforcement fee monthly");
    expect(find(base("Berkeley", "Alameda", landlord), id)).toBeUndefined();
    expect(localize(run(p), es).items.some((i) => i.title.includes("certificación de anfitrión"))).toBe(true);
  });

  it("does not pre-commit Berkeley landlords' calendars to the conditional Measure X date", () => {
    const id = "berkeley.rent-board-registration";
    const item = find(base("Berkeley", "Alameda", landlord), id);
    expect(item?.description).toContain("September 30");
    expect(item?.description).toContain("subject to city certification");
    expect(item?.nextDue).toBeUndefined();
    expect(find(base("Berkeley", "Alameda", host), id)).toBeUndefined();
  });

  it("shows Oakland filing tiers without borrowing unrelated total annual revenue", () => {
    const id = "oakland.city-lodging-tax-reporting-tiers";
    const p = base("Oakland", "Alameda", { ...hotel, annualRevenue: 10_000_000 });
    const item = find(p, id);
    expect(item?.description).toContain("over $100,000");
    expect(item?.description).toContain("$5,000 to $99,999");
    expect(item?.description).toContain("annually by January 31");
    expect(item?.description).toContain("does not authorize the property’s land use");
    expect(item?.nextDue).toBeUndefined();
    expect(find(base("Oakland", "Alameda", landlord), id)).toBeUndefined();
  });

  it("models Pasadena's residential registry separately from the short-term lodging report", () => {
    const id = "pasadena.residential-rental-registry";
    const item = find(base("Pasadena", "Los Angeles", landlord), id);
    expect(item?.description).toContain("October 31");
    expect(item?.description).toContain("within 30 days");
    expect(find(base("Pasadena", "Los Angeles", host), id)).toBeUndefined();
  });

  it("keeps the Santa Monica first-business-day due date separate from delinquency", () => {
    const id = "santa-monica.transient-occupancy-tax";
    const item = find(base("Santa Monica", "Los Angeles", host), id);
    expect(item?.description).toContain("15% for hotels and motels and 17% for home-sharing");
    expect(item?.description).toContain("first business day");
    expect(item?.description).toContain("last day of that month is delinquent");
    expect(find(base("Los Angeles", "Los Angeles", host), id)).toBeUndefined();
  });

  it("requires both Alhambra permit and rental business license without giving them to hotels", () => {
    const id = "alhambra.residential-short-term-rental-permit";
    expect(find(base("Alhambra", "Los Angeles", host), id)?.description).toContain(
      "both a residential rental business license and a short-term rental permit",
    );
    expect(find(base("Alhambra", "Los Angeles", hotel), id)).toBeUndefined();
  });

  it("limits the LA business-tax tenant list to commercial property operators in the city", () => {
    const id = "los-angeles.commercial-tenant-listing";
    const commercial = { naics: "531120" };
    const item = find(base("Los Angeles", "Los Angeles", commercial), id);
    expect(item?.description).toContain("Section VII");
    expect(item?.description).toContain("sublessors");
    expect(find(base("Los Angeles", "Los Angeles", landlord), id)).toBeUndefined();
    expect(find(base("Santa Monica", "Los Angeles", commercial), id)).toBeUndefined();
  });
});
