import { describe, expect, it } from "vitest";
import { CITIES } from "../src/data/cities";
import { DUTY_ITEMS } from "../src/data/duties";
import { evaluate, type BusinessProfile } from "../src";
import { localize } from "../src/i18n";
import { es } from "../src/locales/es";

const cities = CITIES.CA!;
const duties = DUTY_ITEMS.CA!;
const opts = { asOf: "2026-12-09" };
const base = (city: string, county: string, more: Partial<BusinessProfile> = {}): BusinessProfile => ({
  entityType: "sole_proprietorship",
  state: "CA",
  city,
  county,
  ...more,
});
const host = { activities: ["short-term-rental"] };
const hotel = { naics: "721110" };
const landlord = { naics: "531110" };
const run = (p: BusinessProfile) => evaluate(p, opts);
const titles = new Map(
  [...cities.flatMap<{ id: string; title: string }>((c) => c.items), ...duties].map((item) => [
    item.id,
    item.title,
  ]),
);
const find = (p: BusinessProfile, id: string, rule = "local.seeded-city") => {
  const title = titles.get(id);
  if (!title) {
    throw new Error(`Missing audited rule ${id}`);
  }
  return run(p).items.find((i) => i.ruleId === rule && i.title === title);
};

describe("California city license and rental data", () => {
  it("removes only the generic city license for an officially verified negative, not Lafayette permits", () => {
    const lafayette = base("Lafayette", "Contra Costa", { activities: ["construction"] });
    const items = run(lafayette).items;
    expect(items.some((i) => i.ruleId === "local.business-license")).toBe(false);
    expect(find(lafayette, "lafayette.building-permit")).toBeDefined();
    expect(cities.find((c) => c.city === "Lafayette")?.notRequired).toEqual(["business_license"]);
    expect(
      run(base("Lafayette", "Tippecanoe", { state: "IN" })).items.some(
        (i) => i.ruleId === "local.business-license",
      ),
    ).toBe(true);
  });

  it("keeps Belmont registration for exempt businesses and calendars filing, not payment", () => {
    const p = base("Belmont", "San Mateo", { annualRevenue: 500 });
    const item = find(p, "belmont.business-license");
    expect(item?.nextDue).toBe("2027-02-01");
    expect(item?.description).toContain("less than $10,000 in gross receipts in Belmont");
    expect(item?.description).toContain("pay by March 1");
    expect(item?.description).toContain("registration and the state accessibility fee still apply");
  });

  it("confirms San Bruno pre-opening registration and preserves the July renewal", () => {
    const item = find(base("San Bruno", "San Mateo"), "san-bruno.business-tax-certificate");
    expect(item?.kind).not.toBe("prompt");
    expect(item?.nextDue).toBe("2027-07-01");
    expect(item?.description).toContain("before starting");
    expect(item?.description).toContain("apartment properties");
  });

  it("does not invent a San Mateo tax anniversary and calls out separate branches and first-year true-up", () => {
    const item = find(base("San Mateo", "San Mateo"), "sanmateo-ca.business-tax");
    expect(item?.nextDue).toBeUndefined();
    expect(item?.description).toContain("separate certificate for each branch");
    expect(item?.description).toContain("within 30 days after that certificate period ends");
  });

  it("shows Oakland residential zoning separately from lodging tax and not on a hotel plan", () => {
    const id = "oakland.residential-short-stay-zoning";
    const p = base("Oakland", "Alameda", host);
    expect(find(p, id)?.description).toContain("does not authorize the land use");
    expect(find(p, id)?.description).toContain("under 30 days");
    expect(find(base("Oakland", "Alameda", hotel), id)).toBeUndefined();
    expect(find(base("Berkeley", "Alameda", host), id)).toBeUndefined();
    expect(localize(run(p), es).items.some((i) => i.title.includes("zonificación de Oakland antes"))).toBe(
      true,
    );
  });

  it("does not treat Oakland owner-occupied relief as a blanket waiver or extend it to hosts", () => {
    const id = "oakland.owner-occupied-residential-business-tax-relief";
    const item = find(base("Oakland", "Alameda", landlord), id);
    expect(item?.description).toContain("through 2030");
    expect(item?.description).toContain("at least 31 days");
    expect(item?.description).toContain("recertify on the annual renewal by March 1");
    expect(item?.nextDue).toBeUndefined();
    expect(find(base("Oakland", "Alameda", host), id)).toBeUndefined();
  });

  it("distinguishes Orinda’s hosted-only renewal from quarterly tax", () => {
    const id = "orinda.short-term-rental-registration";
    const item = find(base("Orinda", "Contra Costa", host), id);
    expect(item?.description).toContain("stay there overnight");
    expect(item?.description).toContain("at least two nights");
    expect(item?.description).toContain("one year after issuance");
    expect(item?.description).toContain("last day of the month following each quarter");
    expect(item?.nextDue).toBeUndefined();
    expect(find(base("Orinda", "Contra Costa", landlord), id)).toBeUndefined();
  });

  it("gives San Mateo residential hosts July 1 registration guidance, not generic hotel instructions", () => {
    const id = "san-mateo.residential-short-term-rental-registration";
    const item = find(base("San Mateo", "San Mateo", host), id);
    expect(item?.description).toContain("120 days in the year measured from registration");
    expect(item?.description).toContain("Renew the registration by July 1");
    expect(item?.description).toContain("Accessory dwelling units are excluded");
    expect(find(base("San Mateo", "San Mateo", hotel), id)).toBeUndefined();
  });

  it("shows Alhambra relocation as a conditional landlord obligation distinct from hosting", () => {
    const id = "alhambra.no-fault-rental-relocation";
    const item = find(base("Alhambra", "Los Angeles", landlord), id);
    expect(item?.description).toContain("three months’ rent");
    expect(item?.description).toContain("four or fewer units unless demolition or substantial remodel");
    expect(item?.nextDue).toBeUndefined();
    expect(find(base("Alhambra", "Los Angeles", host), id)).toBeUndefined();
    expect(find(base("Pasadena", "Los Angeles", landlord), id)).toBeUndefined();
  });

  it("makes SB 721 a conditional apartment inspection rather than a fabricated statewide calendar date", () => {
    const id = "ca.apartment-exterior-elevated-element-inspection";
    const rule = "state.duties";
    const item = find(base("Alhambra", "Los Angeles", landlord), id, rule);
    expect(item?.description).toContain("three or more multifamily dwelling units");
    expect(item?.description).toContain("initial January 1, 2026 deadline");
    expect(item?.description).toContain("six years after the certificate of occupancy");
    expect(item?.nextDue).toBeUndefined();
    expect(find(base("Alhambra", "Los Angeles", hotel), id, rule)).toBeUndefined();
    expect(find(base("Reno", "Washoe", { ...landlord, state: "NV" }), id, rule)).toBeUndefined();
  });
});
