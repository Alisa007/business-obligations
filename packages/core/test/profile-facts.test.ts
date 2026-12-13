import { describe, expect, it } from "vitest";
import { evaluate, type BusinessProfile } from "../src";
import {
  hasEmployees,
  hasStaff,
  isCCorp,
  isNonprofit,
  isPhysical,
  isSoleProprietorship,
  sellsGoods,
  taxedAsCorporation,
} from "../src/entity";

const base: BusinessProfile = { entityType: "llc", state: "TX", city: "Austin", county: "Travis" };
const resolved = (over: Partial<BusinessProfile>) => evaluate({ ...base, ...over }).profile;

describe("food service is resolved once", () => {
  it("is false for a business with no sign of serving food", () => {
    expect(resolved({}).foodService).toBe(false);
    expect(resolved({ industry: "retail", activities: ["lodging"] }).foodService).toBe(false);
  });

  it.each<[string, Partial<BusinessProfile>]>([
    ["says so", { foodService: true }],
    ["is a restaurant", { industry: "restaurant" }],
    ["has a restaurant NAICS code", { naics: "722511" }],
    [
      "has a restaurant NAICS code but another industry",
      { naics: "722410", industry: "alcohol", alcoholActivity: "retail" },
    ],
    ["lists the food_service activity", { activities: ["food_service"] }],
  ])("is true when the business %s", (_, over) => {
    expect(resolved(over).foodService).toBe(true);
  });

  it("is not set by a grocery NAICS code (a retail food business, not food service)", () => {
    expect(resolved({ naics: "445110" }).foodService).toBe(false);
  });

  it("brings the food permit for non-restaurants in whichever way the business says it serves food", () => {
    const permit = (over: Partial<BusinessProfile>) =>
      evaluate({ ...base, industry: "retail", ...over }).items.some(
        (i) => i.ruleId === "industry.food-service-premises",
      );
    expect(permit({})).toBe(false);
    expect(permit({ foodService: true })).toBe(true);
    expect(permit({ activities: ["food_service"] })).toBe(true);
    expect(permit({ industry: "restaurant" })).toBe(false);
  });
});

describe("entity and presence helpers", () => {
  const p = (over: Partial<BusinessProfile>) => resolved(over);

  it("has employees means more than zero, counting full-time staff when the headcount is omitted", () => {
    expect(hasEmployees(p({}))).toBe(false);
    expect(hasEmployees(p({ employeeCount: 1 }))).toBe(true);
    expect(hasEmployees(p({ fullTimeEmployeeCount: 2 }))).toBe(true);
  });

  it("tells corporations, sole proprietors and nonprofits apart", () => {
    expect(isSoleProprietorship(p({ entityType: "sole_proprietorship" }))).toBe(true);
    expect(isSoleProprietorship(p({ entityType: "llc" }))).toBe(false);
    expect(isNonprofit(p({ entityType: "nonprofit" }))).toBe(true);
    expect(isNonprofit(p({ entityType: "c_corp" }))).toBe(false);
    expect(isCCorp(p({ entityType: "c_corp" }))).toBe(true);
    expect(isCCorp(p({ entityType: "s_corp" }))).toBe(false);
  });

  it("taxed as a corporation covers C and S corporations, and LLCs that elect either", () => {
    expect(taxedAsCorporation(p({ entityType: "c_corp" }))).toBe(true);
    expect(taxedAsCorporation(p({ entityType: "s_corp" }))).toBe(true);
    expect(taxedAsCorporation(p({ entityType: "llc", llcTaxClassification: "s_corp" }))).toBe(true);
    expect(taxedAsCorporation(p({ entityType: "llc" }))).toBe(false);
    expect(taxedAsCorporation(p({ entityType: "partnership" }))).toBe(false);
  });

  it("a state counts as physical with staff or property there, or as the home state", () => {
    expect(isPhysical({ state: "TX", home: true, employeeCount: 0, hasProperty: false })).toBe(true);
    expect(isPhysical({ state: "OR", home: false, employeeCount: 0, hasProperty: false })).toBe(false);
    expect(isPhysical({ state: "OR", home: false, employeeCount: 1, hasProperty: false })).toBe(true);
    expect(isPhysical({ state: "OR", home: false, employeeCount: 0, hasProperty: true })).toBe(true);
    expect(hasStaff({ state: "OR", home: false, employeeCount: 0, hasProperty: true })).toBe(false);
  });

  it("sells goods when it says so or is a retailer or restaurant", () => {
    expect(sellsGoods(p({}))).toBe(false);
    expect(sellsGoods(p({ sellsTaxableGoods: true }))).toBe(true);
    expect(sellsGoods(p({ industry: "retail" }))).toBe(true);
    expect(sellsGoods(p({ industry: "restaurant" }))).toBe(true);
  });
});
