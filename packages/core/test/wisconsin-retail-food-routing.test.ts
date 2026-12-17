import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, findCity, localize, planLaunch, type BusinessProfile } from "../src";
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
const cityFood = (p: BusinessProfile) =>
  evaluate(p, { asOf }).items.find(
    (i) => i.jurisdiction === "city" && i.title === "Apply for the local retail food license",
  );

describe("Wisconsin city food licenses and jurisdiction boundaries", () => {
  it.each([
    ["Brown", "De Pere", "deperewi.gov", "De Pere Health Department"],
    ["Racine", "Racine", "cityofracinewi.gov", "City of Racine Public Health Department"],
    ["Outagamie", "Appleton", "appletonwi.gov", "Appleton Health Department"],
    ["Calumet", "Appleton", "appletonwi.gov", "Appleton Health Department"],
    ["Winnebago", "Appleton", "appletonwi.gov", "Appleton Health Department"],
    ["Calumet", "Menasha", "menashawi.gov", "Menasha Health Department"],
    ["Winnebago", "Menasha", "menashawi.gov", "Menasha Health Department"],
    ["Milwaukee", "Milwaukee", "milwaukee.gov", "Milwaukee City Clerk License Division"],
  ])("routes %s / %s to the city applicant office", (county, city, domain, authority) => {
    const p = profile(county, city);
    const row = cityFood(p);
    expect(row?.url?.[0]).toContain(domain);
    expect(row?.authority).toBe(authority);
    expect(row?.nextDue).toBeUndefined();
    expect(countyFood(p)).toBeUndefined();
    expect(cityFood({ ...p, inUnincorporatedArea: true })).toBeUndefined();
    expect(cityFood({ ...p, naics: "722330", activities: ["mobile-food"] })).toBeUndefined();
    expect(cityFood({ ...p, naics: "541511", foodService: false })).toBeUndefined();
    expect(cityFood({ ...p, naics: "445110", foodService: false })?.authority).toBe(authority);
    expect(planLaunch(p, { startDate: asOf }).steps.some((s) => s.item.id === row?.id)).toBe(true);
    expect(localize(evaluate(p, { asOf }), es).items.find((i) => i.id === row?.id)?.description).toContain(
      "solicitud sanitaria local",
    );
  });

  it.each([
    ["Brown", "Green Bay", "stayhealthybc.com"],
    ["Racine", "Burlington", "racinecounty.gov"],
  ])("routes %s / %s to the county applicant office", (county, city, domain) => {
    const p = profile(county, city);
    expect(countyFood(p)?.url?.[0]).toContain(domain);
    expect(cityFood(p)).toBeUndefined();
    expect(countyFood({ ...p, naics: "722330", activities: ["mobile-food"] })).toBeUndefined();
  });

  it("uses physical jurisdiction rather than the postal city for known unincorporated sites", () => {
    expect(countyFood({ ...profile("Brown", "De Pere"), inUnincorporatedArea: true })?.url?.[0]).toContain(
      "stayhealthybc.com",
    );
    expect(countyFood({ ...profile("Racine", "Racine"), inUnincorporatedArea: true })?.url?.[0]).toContain(
      "racinecounty.gov",
    );
    expect(countyFood(profile("Brown", "Oneida"))).toBeUndefined();
  });

  it("separates Green Bay's mobile vendor license and building process from fixed food licensing", () => {
    const p = { ...profile("Brown", "Green Bay"), homeBased: false };
    const mobile = { ...p, naics: "722330", activities: ["mobile-food"] } satisfies BusinessProfile;
    const find = (x: BusinessProfile) =>
      evaluate(x, { asOf }).items.find((i) => i.title.includes("Green Bay mobile food vendor"));
    const row = find(mobile);
    expect(row?.url).toEqual(["https://www.greenbaywi.gov/232/Mobile-Food-Vendor"]);
    expect(row?.description).toContain("December 31");
    expect(row?.nextDue).toBeUndefined();
    expect(find(p)).toBeUndefined();
    expect(find({ ...mobile, inUnincorporatedArea: true })).toBeUndefined();
    expect(countyFood(mobile)).toBeUndefined();
    expect(
      buildCalendar(mobile, { from: asOf, to: "2028-01-01" }).events.some((e) => e.itemId === row?.id),
    ).toBe(false);
    const building = (x: BusinessProfile) =>
      evaluate(x, { asOf }).items.find((i) => i.ruleId === "local.certificate-of-occupancy");
    expect(building(p)?.url).toEqual(["https://www.greenbaywi.gov/315/Permitting-Process"]);
    expect(building({ ...p, homeBased: true })).toBeUndefined();
    expect(building({ ...p, inUnincorporatedArea: true })?.url?.[0]).not.toContain("greenbaywi.gov");
  });

  it("reports Milwaukee's official no-general-license policy without removing other permits", () => {
    const data = findCity("WI", "Milwaukee", "Milwaukee");
    expect(data?.note).toContain("does not issue a general business license");
    expect(data?.sourceUrl?.[0]).toContain("city.milwaukee.gov");
    expect(cityFood(profile("Milwaukee", "Milwaukee"))).toBeDefined();
  });
});
