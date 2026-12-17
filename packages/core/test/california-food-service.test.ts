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
const run = (p: BusinessProfile) => evaluate(p, opts);
const titles = new Map(
  [...cities.flatMap<{ id: string; title: string }>((c) => c.items), ...duties].map((i) => [i.id, i.title]),
);
const item = (p: BusinessProfile, id: string, rule = "local.seeded-city") => {
  const title = titles.get(id);
  if (!title) {
    throw new Error(`Missing audited data row ${id}`);
  }
  return run(p).items.find((i) => i.ruleId === rule && i.title === title);
};

describe("California city premises and food service data", () => {
  it("surfaces Mission Viejo's pre-opening commercial occupancy check instead of the generic card", () => {
    const id = "mission-viejo.commercial-certificate-of-occupancy";
    const p = base("Mission Viejo", "Orange");
    expect(item(p, id)?.description).toContain("even when it does not need tenant improvements");
    expect(run(p).items.some((i) => i.ruleId === "local.certificate-of-occupancy")).toBe(false);
    expect(item({ ...p, homeBased: true }, id)).toBeUndefined();
  });

  it("does not require a new certificate on a Dana Point ownership or name change alone", () => {
    const id = "dana-point.conditional-certificate-of-occupancy";
    const p = base("Dana Point", "Orange");
    expect(item(p, id)?.description).toContain("same use and no work requiring a permit");
    expect(item(p, id)?.description).toContain("A change of owner or business name alone is not a trigger");
    expect(item(p, id)?.description).toContain("registration program is voluntary");
    expect(item({ ...p, homeBased: true }, id)).toBeUndefined();
    expect(item(base("Mission Viejo", "Orange"), id)).toBeUndefined();
  });

  it("distinguishes Aliso Viejo commercial registration from a general or home business license", () => {
    const id = "aliso-viejo.commercial-business-registration";
    const p = base("Aliso Viejo", "Orange");
    expect(item(p, id)?.description).toContain("business registration form and floor plan");
    expect(item(p, id)?.description).toContain("established businesses based outside the City");
    expect(item({ ...p, homeBased: true }, id)).toBeUndefined();
    expect(item(base("Dana Point", "Orange"), id)).toBeUndefined();
  });

  it("adds San Mateo prepared-food materials and purchase records without broadening to all retail", () => {
    const id = "san-mateo.disposable-food-service-ware";
    const p = base("San Mateo", "San Mateo", { foodService: true });
    expect(item(p, id)?.description).toContain("at least three years");
    expect(item(p, id)?.description).toContain("noncompostable straws requested for medical needs");
    expect(item(base("San Mateo", "San Mateo", { naics: "448140" }), id)).toBeUndefined();
    expect(item(base("Belmont", "San Mateo", { foodService: true }), id)).toBeUndefined();
  });

  it("applies Oakland dine-in and takeout duties to restaurants but not an unrelated retail plan", () => {
    const id = "oakland.reusable-foodware";
    const p = base("Oakland", "Alameda", { industry: "restaurant" });
    expect(item(p, id)?.description).toContain("Since July 1, 2025");
    expect(item(p, id)?.description).toContain("customer-provided reusable containers when clean and safe");
    expect(item(p, id)?.nextDue).toBeUndefined();
    expect(item(base("Oakland", "Alameda", { industry: "retail" }), id)).toBeUndefined();
    expect(
      localize(run(p), es).items.some((i) => i.title.includes("artículos reutilizables para consumo")),
    ).toBe(true);
  });

  it("retains Berkeley certification and benefit-card cup-charge exemption", () => {
    const id = "berkeley.single-use-foodware";
    const p = base("Berkeley", "Alameda", { naics: "722513" });
    expect(item(p, id)?.description).toContain("BPI-certified compostable");
    expect(item(p, id)?.description).toContain("$0.25");
    expect(item(p, id)?.description).toContain("a WIC card or voucher or an EBT card are exempt");
    expect(item(base("Albany", "Alameda", { naics: "722513" }), id)).toBeUndefined();
  });

  it("keeps Albany's material and disability exceptions distinct from Berkeley's rule", () => {
    const id = "albany.sustainable-foodware";
    const p = base("Albany", "Alameda", { activities: ["food-truck"] });
    expect(item(p, id)?.description).toContain("compostable natural fiber, glass or aluminum");
    expect(item(p, id)?.description).toContain("people with disabilities are exempt");
    expect(item(p, id)?.description).toContain("which the vendor retains");
    expect(item(base("Berkeley", "Alameda", { activities: ["food-truck"] }), id)).toBeUndefined();
  });

  it("provides AB 1276 only for food-related profiles and distinguishes accessories from containers", () => {
    const id = "ca.single-use-foodware-accessories-on-request";
    const scope = "state.duties";
    const p = base("Fresno", "Fresno", { foodService: true });
    expect(item(p, id, scope)?.description).toContain("only the items a customer selects");
    expect(item(p, id, scope)?.description).toContain("not a ban on all disposable food containers");
    expect(item(base("Reno", "Washoe", { state: "NV", foodService: true }), id, scope)).toBeUndefined();
    expect(item(base("Fresno", "Fresno", { naics: "541511" }), id, scope)).toBeUndefined();
  });

  it("renders edible food recovery as conditional and does not invent a statewide filing date", () => {
    const id = "ca.commercial-edible-food-recovery";
    const scope = "state.duties";
    const p = base("Fresno", "Fresno", { naics: "722511", floorAreaSqFt: 4900 });
    expect(item(p, id, scope)).toMatchObject({ kind: "prompt" });
    expect(item(p, id, scope)?.description).toContain("at least 5,000 square feet or 250 seats");
    expect(item(p, id, scope)?.description).toContain("monthly pounds by recipient");
    expect(item(p, id, scope)?.nextDue).toBeUndefined();
    expect(item(base("Fresno", "Fresno", { naics: "541511" }), id, scope)).toBeUndefined();
  });

  it("does not conflate California carryout bag limits with foodware or every retail business", () => {
    const id = "ca.retail-carryout-bag-restrictions";
    const scope = "state.duties";
    const p = base("Fresno", "Fresno", { naics: "445110" });
    expect(item(p, id, scope)?.description).toContain("only qualifying recycled paper bags");
    expect(item(p, id, scope)?.description).toContain("at least $0.10");
    expect(item(p, id, scope)?.description).toContain("January 1, 2028");
    expect(item(p, id, scope)?.nextDue).toBeUndefined();
    expect(item(base("Fresno", "Fresno", { naics: "722511" }), id, scope)).toBeUndefined();
  });
});
