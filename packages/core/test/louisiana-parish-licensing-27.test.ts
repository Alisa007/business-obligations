import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, planLaunch, type BusinessProfile } from "../src";

const asOf = "2026-12-10";
const p = (city: string, county: string, overrides: Partial<BusinessProfile> = {}): BusinessProfile => ({
  entityType: "llc",
  state: "LA",
  city,
  county,
  ...overrides,
});
const items = (profile: BusinessProfile) => evaluate(profile, { asOf }).items;
const find = (profile: BusinessProfile, text: string) =>
  items(profile).find((item) => item.title.includes(text));
const alcohol = { activities: ["alcohol_sales"] } as const;
const alcoholProfile = { activities: [...alcohol.activities] };

describe("Louisiana parish and city source routing", () => {
  it("separates Caddo Parish and Shreveport alcohol without using a mailing city as proof", () => {
    expect(find(p("Shreveport", "Caddo Parish", alcoholProfile), "unincorporated Caddo")).toBeUndefined();
    expect(
      find(
        p("Shreveport", "Caddo Parish", { ...alcoholProfile, inUnincorporatedArea: true }),
        "unincorporated Caddo Parish alcohol",
      ),
    ).toMatchObject({ jurisdiction: "county", authority: "Parish of Caddo Department of Finance" });
    expect(find(p("Blanchard", "Caddo Parish"), "unincorporated Caddo Parish alcohol")).toBeUndefined();
  });

  it("adds a city alcohol check in Monroe only for relevant businesses", () => {
    expect(find(p("Monroe", "Ouachita"), "Monroe alcoholic beverage")).toBeUndefined();
    expect(find(p("Monroe", "Ouachita", alcoholProfile), "Monroe alcoholic beverage")).toMatchObject({
      jurisdiction: "city",
      kind: "prompt",
    });
    expect(find(p("West Monroe", "Ouachita", alcoholProfile), "Monroe alcoholic beverage")).toBeUndefined();
  });

  it("checks separate unincorporated commercial zoning in Natchitoches Parish", () => {
    const profile = p("Natchitoches", "Natchitoches", { homeBased: false });
    expect(find(profile, "commercial zoning and permits in unincorporated Natchitoches")).toBeUndefined();
    expect(
      find(
        { ...profile, inUnincorporatedArea: true },
        "commercial zoning and permits in unincorporated Natchitoches",
      ),
    ).toMatchObject({ jurisdiction: "county", kind: "prompt" });
  });

  it("separates Bossier Parish alcohol and building paths from the city's procedures", () => {
    const profile = p("Bossier City", "Bossier", { ...alcoholProfile, projectTypes: ["alteration"] });
    expect(find(profile, "unincorporated Bossier Parish alcohol")).toBeUndefined();
    expect(find(profile, "unincorporated Bossier Parish building")).toBeUndefined();
    const outside = { ...profile, inUnincorporatedArea: true };
    expect(find(outside, "Bossier City local alcohol")).toBeUndefined();
    expect(find(outside, "unincorporated Bossier Parish alcohol")?.description).toContain("Parish-Alcohol");
    expect(find(outside, "unincorporated Bossier Parish building")?.url).toContain(
      "https://www.bossierparishla.gov/residents/parish-building-permits",
    );
    expect(
      find(
        p("Bossier City", "Bossier", { inUnincorporatedArea: true }),
        "unincorporated Bossier Parish building",
      ),
    ).toBeUndefined();
  });

  it("keeps Terrebonne occupational, alcohol and sales filings distinct and avoids invented dates", () => {
    const profile = p("Houma", "Terrebonne Parish", { ...alcoholProfile, sellsTaxableGoods: true });
    expect(find(profile, "Terrebonne Parish occupational license")?.description).toContain("February 28");
    expect(find(profile, "Terrebonne Parish beer or liquor license")?.description).toContain(
      "$25 application fee",
    );
    expect(find(profile, "Terrebonne Parish sales and use tax return")).toMatchObject({
      formId: "Terrebonne Parish Sales and Use Tax Return",
      frequency: "ongoing",
    });
    expect(
      find(
        p("Houma", "Terrebonne", { sellsTaxableGoods: true, activities: ["marketplace_only"] }),
        "Terrebonne Parish sales and use tax return",
      ),
    ).toBeUndefined();
    expect(
      buildCalendar(profile, { from: "2027-01-01", to: "2027-12-31" }).events.some((x) =>
        x.title.includes("Terrebonne Parish sales"),
      ),
    ).toBe(false);
  });

  it("checks the right Houma local permit in commercial and home startup plans", () => {
    const regular = p("Houma", "Terrebonne", { homeBased: false });
    const home = { ...regular, homeBased: true };
    expect(find(regular, "change-of-occupancy approval in Houma")).toMatchObject({ kind: "prompt" });
    expect(find(home, "change-of-occupancy approval in Houma")).toBeUndefined();
    expect(find(home, "zoning approval for a Houma home business")).toMatchObject({ kind: "prompt" });
    expect(items(home).some((item) => item.ruleId === "local.home-occupation")).toBe(false);
    expect(
      planLaunch(regular, { startDate: asOf }).steps.some((step) =>
        step.item.title.includes("change-of-occupancy approval in Houma"),
      ),
    ).toBe(true);
  });
});
