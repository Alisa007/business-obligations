import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const profile = (city: string, county: string, extra?: Partial<BusinessProfile>): BusinessProfile => ({
  entityType: "llc",
  state: "CA",
  city,
  county,
  ...extra,
});
const asOf = "2026-12-09";
const window = { from: "2027-01-01", to: "2027-12-31" };
const plan = (p: BusinessProfile) => evaluate(p, { asOf });
const offer = profile("Altadena", "Los Angeles", { employeeCount: 4, industry: "retail" });
const sf = profile("San Francisco", "San Francisco", { employeeCount: 9 });
const oakland = profile("Oakland", "Alameda", { employeeCount: 2, homeBased: true });
const familyHome = { ...oakland, industry: "childcare", activities: ["family-child-care-home"] } as const;
const familyProfile: BusinessProfile = { ...familyHome, activities: [...familyHome.activities] };

describe("California child care and location-specific data", () => {
  it("does not generate local business tax, zoning, or home occupation for a declared qualifying family child care home", () => {
    const result = plan(familyProfile);
    const home = result.items.find((i) => i.ruleId === "industry.childcare");
    expect(home).toMatchObject({ jurisdiction: "state", kind: "prompt", frequency: "once" });
    expect(home?.title).toContain("Family Child Care Home license");
    expect(home?.description).toMatch(/unless a state licensing exemption applies.*residential use by right/);
    expect(
      result.items.filter(
        (i) =>
          ["city", "county"].includes(i.jurisdiction) &&
          ["business_license", "home_occupation", "zoning"].includes(i.obligationType ?? ""),
      ),
    ).toEqual([]);
    expect(
      result.items.some((i) => i.ruleId === "local.home-occupation" || i.ruleId === "local.business-license"),
    ).toBe(false);
    const ics = toICS(buildCalendar(familyProfile, window).events);
    expect(ics).not.toContain("Oakland Business Tax Certificate");
    expect(result.items.some((i) => i.obligationType === "property_tax_return")).toBe(true);
  });

  it("does not exempt a center, a mixed business or home childcare without a declared family home", () => {
    for (const variant of [
      { ...familyProfile, homeBased: false },
      { ...familyProfile, activities: ["family-child-care-home", "other-business"] },
      { ...familyProfile, activities: [] },
    ]) {
      const result = plan(variant);
      const childcare = result.items.find((i) => i.ruleId === "industry.childcare");
      expect(childcare?.title).toContain("license and facility type");
      expect(childcare?.description).toContain("does not apply to child care centers");
      expect(result.items.some((i) => i.title.includes("Oakland Business Tax Certificate"))).toBe(true);
    }
    expect(
      plan(
        profile("Austin", "Travis", {
          state: "TX",
          industry: "childcare",
          homeBased: true,
          activities: ["family-child-care-home"],
        }),
      ).items.find((i) => i.ruleId === "industry.childcare")?.state,
    ).toBe("TX");
    const naics = plan(profile("Oakland", "Alameda", { naics: "624410" })).items;
    expect(naics.filter((i) => /child care.*license/i.test(i.title))).toHaveLength(1);
  });

  it("does not invent a local due date for home child care when its licensing classification is unknown", () => {
    const p = { ...familyProfile, activities: [] };
    const tax = plan(p).items.find((i) => i.title.includes("Oakland Business Tax Certificate"));
    expect(tax).toMatchObject({ kind: "prompt", jurisdiction: "city" });
    expect(tax?.description).toContain("If your operation does not qualify");
    expect(tax?.nextDue).toBeUndefined();
    expect(toICS(buildCalendar(p, window).events)).not.toContain("Oakland Business Tax Certificate");
  });

  it("documents Oakland address clearance as a tax certificate prerequisite without duplicating home zoning", () => {
    const items = plan(oakland).items;
    const approval = items.find((i) => i.title.startsWith("Obtain Oakland zoning clearance"));
    expect(approval).toMatchObject({
      category: "permit",
      obligationType: "zoning",
      frequency: "once",
      jurisdiction: "city",
    });
    expect(approval?.description).toContain("before applying for a Business Tax Certificate");
    expect(items.find((i) => i.ruleId === "local.home-occupation")?.preemptedBy).toBe(approval?.id);
    expect(items.some((i) => i.title.includes("Oakland Business Tax Certificate"))).toBe(true);
  });

  it("limits Commercial Rents Tax to potentially covered lessors and never dates it on global revenue", () => {
    const tax = (p: BusinessProfile) => plan(p).items.find((i) => i.title.includes("Commercial Rents Tax"));
    expect(tax({ ...sf, annualRevenue: 2_999_999 })).toBeUndefined();
    expect(tax({ ...sf, naics: "531110" })).toBeUndefined();
    expect(tax({ ...sf, naics: "531120" })).toMatchObject({ kind: "prompt", jurisdiction: "city" });
    const lessor = { ...sf, activities: ["commercial-subleasing"], annualRevenue: 5_000_000 };
    expect(tax(lessor)?.description).toMatch(/not on tenants.*\$2,325,000.*indexed from 2026/);
    expect(tax(lessor)?.nextDue).toBeUndefined();
    expect(toICS(buildCalendar(lessor, window).events)).not.toContain("Commercial Rents Tax");
    expect(tax({ ...lessor, city: "Oakland", county: "Alameda" })).toBeUndefined();
  });
});

describe("California employer coverage", () => {
  const laws = [
    ["pregnancy-disability-leave", /four months.*no minimum tenure or hours/],
    ["bereavement-leave", /at least 30 days.*five days.*three months/],
    ["reproductive-loss-leave", /30 days.*five days.*20 days.*12 months/],
    [
      "lactation-accommodation",
      /private, non-bathroom.*written policy.*fewer than 50.*does not automatically exempt/,
    ],
    [
      "pay-data-reporting",
      /100 or more payroll employees.*100 or more labor contractor employees.*second Wednesday of May.*May 12, 2027.*23 job categories/,
    ],
  ] as const;
  it.each(laws)("uses the correct California conditions (%s)", (key, details) => {
    const find = (p: BusinessProfile) => plan(p).items.find((i) => i.id.endsWith(`ca.${key}`));
    const rule = find(sf);
    expect(rule).toMatchObject({ jurisdiction: "state", state: "CA" });
    expect(rule?.description).toMatch(details);
    expect(rule?.nextDue).toBeUndefined();
    expect(find({ ...sf, employeeCount: 0 })).toBeUndefined();
    expect(find(profile("Austin", "Travis", { state: "TX", employeeCount: 110 }))).toBeUndefined();
    expect(
      find(profile("Austin", "Travis", { state: "TX", multistate: [{ state: "CA", employeeCount: 3 }] }))
        ?.state,
    ).toBe("CA");
  });

  it("only gives unincorporated Los Angeles County hiring and scheduling checks where relevant", () => {
    const countyRules = (p: BusinessProfile) =>
      plan(p).items.filter((i) => i.ruleId.startsWith("local.la-county-"));
    const altadena = countyRules(offer);
    expect(altadena.map((i) => i.ruleId)).toEqual([
      "local.la-county-fair-chance",
      "local.la-county-fair-workweek",
    ]);
    expect(
      altadena.every((i) => i.kind === "prompt" && i.jurisdiction === "county" && i.fips === "06037"),
    ).toBe(true);
    expect(altadena[0]?.description).toMatch(/unincorporated.*five employees.*two hours/);
    expect(altadena[1]?.description).toMatch(/300 employees worldwide.*14 days/);
    expect(countyRules({ ...offer, industry: "general" })).toHaveLength(1);
    expect(countyRules({ ...offer, city: "Unmapped work location" })).toHaveLength(2);
    expect(countyRules({ ...offer, city: "Los Angeles" })).toHaveLength(0);
    expect(countyRules({ ...offer, city: "Pasadena" })).toHaveLength(0);
    expect(countyRules({ ...offer, city: "La Cañada Flintridge" })).toHaveLength(0);
    expect(
      countyRules({ ...offer, city: "Los Angeles", activities: ["unincorporated-la-county-worksite"] }),
    ).toHaveLength(2);
    expect(countyRules({ ...offer, city: "Oakland", county: "Alameda" })).toHaveLength(0);
    expect(countyRules({ ...offer, employeeCount: 0 })).toHaveLength(0);
    expect(toICS(buildCalendar(offer, window).events)).not.toMatch(
      /Los Angeles County Fair (Chance|Workweek)/,
    );
  });

  it("localizes the new state and local steps in Spanish", () => {
    const localized = localize(plan(offer), es);
    expect(localized.items.find((i) => i.ruleId === "local.la-county-fair-workweek")?.title).toContain(
      "Semana Laboral Justa",
    );
    expect(localized.items.find((i) => i.id.endsWith("ca.bereavement-leave"))?.description).toContain(
      "hasta cinco días",
    );
  });
});
