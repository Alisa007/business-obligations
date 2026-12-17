import { describe, expect, it } from "vitest";
import { COUNTIES } from "../src/data/counties";
import { DUTY_ITEMS } from "../src/data/duties";
import { evaluate, type BusinessProfile } from "../src";
import { localize } from "../src/i18n";
import { es } from "../src/locales/es";

const counties = COUNTIES.CA!;
const duties = DUTY_ITEMS.CA!;
const opts = { asOf: "2026-12-09" };
const base = (city: string, county: string, more: Partial<BusinessProfile> = {}): BusinessProfile => ({
  entityType: "sole_proprietorship",
  state: "CA",
  city,
  county,
  ...more,
});
const run = (profile: BusinessProfile) => evaluate(profile, opts);
const titles = new Map(
  [...counties.flatMap<{ id: string; title: string }>((c) => c.items), ...duties].map((it) => [
    it.id,
    it.title,
  ]),
);
const item = (p: BusinessProfile, id: string) => {
  const title = titles.get(id);
  if (!title) {
    throw new Error(`Missing audited data row ${id}`);
  }
  return run(p).items.find(
    (i) => i.title === title && i.ruleId === (id.startsWith("ca.") ? "state.duties" : "local.seeded-county"),
  );
};
const selected = (city: string, county: string, activity: string) =>
  base(city, county, { activities: [activity] });
const soldIntoCalifornia = (activity: string) => selected("Reno", "Washoe", activity);

describe("California service areas and retail product duties", () => {
  it("does not send an incorporated Orange County address to the county's building or zoning authority", () => {
    for (const id of ["orange.local-zoning", "orange.local-building"]) {
      const build = { naics: "236220" };
      expect(item(base("anaheim", "Orange County", build), id)).toBeUndefined();
      expect(item(base("Dana Point", "Orange", build), id)).toBeUndefined();
      expect(item(base("North Tustin", "Orange", build), id)).toMatchObject({ kind: "prompt" });
      expect(
        item(base("Orange", "Orange", { ...build, activities: ["unincorporated-orange-county-site"] }), id),
      ).toBeDefined();
    }
  });

  it("routes fire separately to OCFA for member cities and the unincorporated county", () => {
    const id = "orange.local-fire";
    expect(item(base("Mission Viejo", "Orange"), id)).toMatchObject({
      authority: "Orange County Fire Authority",
    });
    expect(item(base("North Tustin", "Orange"), id)).toBeDefined();
    expect(item(base("City of Newport Beach", "Orange"), id)).toBeUndefined();
    expect(item(base("Orange", "Orange"), id)).toBeUndefined();
  });

  it("uses San Mateo County's model ordinance adoption list rather than all cities or all businesses", () => {
    const id = "san-mateo-ca.foodware-aware-jurisdictions";
    const restaurant = (city: string) => base(city, "San Mateo", { foodService: true });
    const p = restaurant("Half Moon Bay");
    expect(item(p, id)?.description).toContain("Daly City, Half Moon Bay and Pacifica");
    expect(item(restaurant("Pescadero"), id)).toBeDefined();
    expect(item(restaurant("East Palo Alto"), id)).toBeUndefined();
    expect(item(restaurant("San Mateo"), id)).toBeUndefined();
    expect(item(base("Half Moon Bay", "San Mateo", { naics: "541511" }), id)).toBeUndefined();
    expect(localize(run(p), es).items.some((i) => i.title.includes("según el lugar"))).toBe(true);
  });

  it("surfaces SB 54 to a seller outside the state without leaking unrelated California duties", () => {
    const id = "ca.packaging-producer-responsibility";
    const other = { ...soldIntoCalifornia("private-label-brand"), state: "NV" };
    const market = { ...other, multistate: [{ state: "CA", salesUsd: 500 }] };
    expect(item(other, id)).toBeUndefined();
    expect(item(market, id)).toMatchObject({
      state: "CA",
      kind: "prompt",
      reason: "Business reports sales into California",
    });
    expect(item(market, "ca.unclaimed-property-report")).toBeUndefined();
    expect(item(market, id)?.nextDue).toBeUndefined();
  });

  it("distinguishes current EPS foodware sales restrictions from enrollment and ordinary restaurant use", () => {
    const id = "ca.expanded-polystyrene-foodware-sales";
    const p = selected("Fresno", "Fresno", "eps-foodware-producer");
    expect(item(p, id)?.description).toContain("25% recycling rate");
    expect(item(p, id)?.description).toContain("not a ban on foam packing peanuts");
    expect(item(base("Fresno", "Fresno", { naics: "722511" }), id)).toBeUndefined();
  });

  it("limits the approved state packaging list to a state facility, concessionaire or state contract", () => {
    const id = "ca.state-facility-food-service-packaging";
    const p = selected("Sacramento", "Sacramento", "state-agency-food-service-contract");
    expect(item(p, id)?.description).toContain("CalRecycle’s current approved list");
    expect(item(base("Sacramento", "Sacramento", { naics: "722310" }), id)).toBeUndefined();
  });

  it("distinguishes AB 1200 product materials from the cookware disclosure and works for sales-only profiles", () => {
    const id = "ca.food-packaging-pfas-cookware-disclosure";
    const p = {
      ...soldIntoCalifornia("cookware-manufacturer"),
      state: "NV",
      multistate: [{ state: "CA", salesUsd: 500 }],
    };
    expect(item(p, id)?.description).toContain("plant-fiber food packaging with regulated PFAS");
    expect(item(p, id)?.description).toContain("handles online and on applicable product labels");
    expect(item(base("Fresno", "Fresno", { naics: "722511" }), id)).toBeUndefined();
  });

  it("routes California processed-food facilities to PFR without making a local restaurant renew it", () => {
    const id = "ca.processed-food-registration";
    const p = base("Fresno", "Fresno", { naics: "311821" });
    expect(item(p, id)?.description).toContain("one-year registration expires");
    expect(item(p, id)?.description).toContain("Direct-to-consumer retail facilities");
    expect(item(p, id)?.nextDue).toBeUndefined();
    expect(item(base("Fresno", "Fresno", { naics: "722511" }), id)).toBeUndefined();
    expect(
      item(
        { ...p, city: "Reno", county: "Washoe", state: "NV", multistate: [{ state: "CA", salesUsd: 500 }] },
        id,
      ),
    ).toBeUndefined();
  });

  it("distinguishes qualifying compostable pre-checkout bags from checkout carryout bags", () => {
    const id = "ca.retail-precheckout-bag-materials";
    const p = base("Fresno", "Fresno", { naics: "445110" });
    expect(item(p, id)?.description).toContain("recycled paper or qualifying compostable pre-checkout bags");
    expect(item(p, id)?.description).toContain("at least 15 inches wide");
    expect(item(base("Fresno", "Fresno", { naics: "722511" }), id)).toBeUndefined();
  });

  it("presents California menu allergen disclosure as a chain-specific check", () => {
    const id = "ca.chain-menu-major-allergens";
    const p = base("Fresno", "Fresno", { industry: "restaurant", employeeCount: 2 });
    expect(item(p, id)?.description).toContain("20 or more locations");
    expect(item(p, id)?.description).toContain("accessible written alternative");
    expect(item(p, id)?.description).toContain("including sesame");
    expect(item(p, id)?.kind).toBe("prompt");
    expect(item(p, id)?.nextDue).toBeUndefined();
    expect(item(base("Fresno", "Fresno", { naics: "541511" }), id)).toBeUndefined();
  });
});
