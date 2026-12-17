import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import sources from "../data/sources/CA.json";
import cities from "../data/cities/CA.json";
import counties from "../data/counties/CA.json";

const profiles = (city: string, county: string, attrs: Partial<BusinessProfile> = {}): BusinessProfile => ({
  city,
  county,
  state: "CA",
  entityType: "llc",
  ...attrs,
});

describe("California permit source refresh", () => {
  it("points the cottage-food cards to current Class A and Class B county routes", () => {
    for (const [city, county, tail] of [
      ["Santa Rosa", "Sonoma", "/cottage-food-operations-(cfos)"],
      ["San Rafael", "Marin", "/cottage-food-op"],
      ["Sacramento", "Sacramento", "/cottage-food-operation.html"],
    ] as const) {
      const items = evaluate(
        profiles(city, county, { activities: ["cottage-food"], homeBased: true, naics: "311811" }),
      ).items;
      expect(
        items.some((item) => item.url.some((u) => u.endsWith(tail))),
        county,
      ).toBe(true);
    }
  });

  it("retains the authoritative Fremont and San Mateo pages without broken extras", () => {
    expect(
      cities
        .find((x) => x.name === "Fremont")
        ?.items?.find((x) => x.id === "initial-local-business-registration")?.sources,
    ).toEqual(["fremont-cd1d1"]);
    const sanMateo = counties.find((x) => x.name === "San Mateo");
    expect(
      sanMateo?.items?.some((item) => JSON.stringify(item).includes('"sources":["smchealth-15023"]')),
    ).toBe(true);
    expect(sources).not.toHaveProperty("smchealth-1c9a8");
  });

  it("restores local agency and jurisdiction sources for Marin and Carmichael", () => {
    expect(sources["marincounty-74772"]).toMatch(/marincounty\.gov.*apply-fire-department-permit/);
    expect(sources["marincounty-e4f18"]).toBe(
      "https://cersapps.calepa.ca.gov/Public/Directory/RegulatorDetails/1034",
    );
    const carmichael = cities.find((x) => x.name === "Carmichael");
    expect(carmichael?.status).toBe("none");
    expect(carmichael?.sources).toContain("saccounty-fb695");
    expect(sources["saccounty-fb695"]).toMatch(/maps\/unincorporated-areas\.pdf$/);
  });

  it("uses Sonoma's current mobile permit intake and MEHKO commissary FAQ", () => {
    const item = evaluate(profiles("Santa Rosa", "Sonoma", { activities: ["food-truck"] })).items.find((x) =>
      x.title.includes("Sonoma County’s mobile food facility packet"),
    );
    expect(item?.url.some((u) => u.endsWith("/mobile-food-permit"))).toBe(true);
    expect(item?.url.some((u) => u.endsWith("SonomaCounty-MEHKO-FAQ.pdf"))).toBe(true);
  });

  it("shows Sacramento's home-meal pilot as not open, without a fake calendar entry", () => {
    const p = profiles("Sacramento", "Sacramento", { homeBased: true, activities: ["mehko"] });
    const item = evaluate(p, { asOf: "2026-12-14" }).items.find(
      (x) => x.ruleId === "industry.california-home-food",
    );
    expect(item?.url[0]).toContain("emd.saccounty.gov");
    expect(item?.description).toContain("Applications are not open");
    expect(localizeText(item?.description ?? "", es)).toContain("no se aceptan solicitudes");
    const { events } = buildCalendar(p, { from: "2026-12-14", to: "2027-12-14" });
    expect(events.some((x) => x.itemId === item?.id)).toBe(false);
    expect(toICS(events)).not.toContain("home kitchen pilot");
    const la = evaluate(
      profiles("Los Angeles", "Los Angeles", { homeBased: true, activities: ["mehko"] }),
    ).items.find((x) => x.ruleId === "industry.california-home-food");
    expect(la?.description).not.toContain("Sacramento");
    expect(la?.url.some((u) => new URL(u).hostname === "publichealth.lacounty.gov")).toBe(true);
  });
});
