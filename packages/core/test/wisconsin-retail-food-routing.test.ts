import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localize, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const asOf = "2026-12-17";
const profile = (county: string, city: string): BusinessProfile => ({
  state: "WI",
  county,
  city,
  entityType: "llc",
  foodService: true,
  naics: "722511",
});
const countyFood = (p: BusinessProfile) =>
  evaluate(p, { asOf }).items.find(
    (i) => i.jurisdiction === "county" && /retail food license|food establishment license/i.test(i.title),
  );
const cases = [
  ["Dane", "Madison", "publichealthmdc.com"],
  ["Rock", "Janesville", "co.rock.wi.us"],
  ["Kenosha", "Kenosha", "kenoshacountywi.gov"],
  ["La Crosse", "La Crosse", "lacrossecounty.org"],
  ["Marathon", "Wausau", "marathoncounty.gov"],
  ["Outagamie", "Kaukauna", "outagamie.gov"],
  ["Sheboygan", "Sheboygan", "sheboygancounty.com"],
] as const;
describe("Wisconsin fixed retail food applications", () => {
  it.each(cases)("routes %s establishments to their own source", (county, city, domain) => {
    const p = profile(county, city);
    const row = countyFood(p);
    expect(row?.url?.[0]).toContain(domain);
    expect(row?.nextDue).toBeUndefined();
    expect(planLaunch(p, { startDate: asOf }).steps.some((s) => s.item.id === row?.id)).toBe(true);
    expect(localize(evaluate(p, { asOf }), es).items.find((i) => i.id === row?.id)?.description).toContain(
      "solicitud sanitaria local",
    );
    expect(countyFood({ ...p, naics: "541511", foodService: false })).toBeUndefined();
    expect(countyFood({ ...p, naics: "722330", activities: ["mobile-food"] })).toBeUndefined();
    expect(buildCalendar(p, { from: asOf, to: "2028-01-01" }).events.some((e) => e.itemId === row?.id)).toBe(
      false,
    );
  });
  it("does not send Appleton or Menasha to excluded county health offices", () => {
    expect(countyFood(profile("Outagamie", "Appleton"))).toBeUndefined();
    expect(countyFood(profile("Winnebago", "Appleton"))).toBeUndefined();
    expect(countyFood(profile("Winnebago", "Menasha"))).toBeUndefined();
    expect(countyFood(profile("Winnebago", "Oshkosh"))?.url).toEqual([
      "https://www.winnebagocountywi.gov/347/Environmental-Health",
    ]);
  });
  it("includes grocery retailers regulated by Waukesha County without assuming they serve meals", () => {
    const p = { ...profile("Waukesha", "Waukesha"), foodService: false, naics: "445110" };
    expect(countyFood(p)?.url?.[0]).toContain("waukeshacounty.gov");
  });
});
it("gives Irving commercial tenants the city permit portal, without adding a general license", () => {
  const p: BusinessProfile = {
    state: "TX",
    county: "Dallas",
    city: "Irving",
    entityType: "llc",
    homeBased: false,
  };
  const find = (x: BusinessProfile) =>
    evaluate(x, { asOf }).items.find((i) => i.ruleId === "local.certificate-of-occupancy");
  expect(find(p)?.url).toEqual(["https://irvingtx.gov/Online-Permit-Instructions"]);
  expect(find({ ...p, homeBased: true })).toBeUndefined();
  expect(find({ ...p, city: "Dallas" })?.url?.[0]).not.toContain("irvingtx.gov");
  expect(
    evaluate(p, { asOf }).items.some((i) => i.title.toLowerCase().includes("general business license")),
  ).toBe(false);
});
