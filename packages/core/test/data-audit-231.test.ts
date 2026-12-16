import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const range = { from: "2026-12-15", to: "2027-12-15" };

describe("Local data audit batch 231", () => {
  it.each([
    ["Butte", "Chico", "two weeks", "buttecounty.ca.gov"],
    ["Calaveras", "Angels Camp", "annual permit", "calaverascounty.gov"],
    ["Lassen", "Susanville", "five days", "lassencounty.gov"],
    ["Santa Cruz", "Santa Cruz", "two weeks", "scceh.com"],
    ["Shasta", "Redding", "single-event and annual", "shastacounty.gov"],
    ["Sierra", "Loyalton", "separate community event organizer", "sierracounty.ca.gov"],
    ["Sonoma", "Santa Rosa", "30 days", "sonomacounty.gov"],
  ])("shows the county vendor pathway for %s", (county, city, detail, domain) => {
    const base: BusinessProfile = { state: "CA", county, city, entityType: "llc" };
    const find = (p: BusinessProfile) =>
      evaluate(p).items.find((row) => row.title === `Check ${county} County’s temporary food vendor permit`);
    const booth: BusinessProfile = { ...base, activities: ["food-booth"] };
    const row = find(booth);
    expect(row).toMatchObject({
      jurisdiction: "county",
      obligationType: "food_permit",
      frequency: "per_event",
    });
    expect(row?.description).toContain(detail);
    expect(row?.url?.some((url) => new URL(url).hostname.endsWith(domain))).toBe(true);
    expect(localizeText(row!.description, es)).not.toBe(row!.description);
    expect(find({ ...base, activities: ["food-truck"] })).toBeUndefined();
    expect(find(base)).toBeUndefined();
    expect(buildCalendar(booth, range).events.find((event) => event.title === row?.title)).toBeUndefined();
  });

  it("keeps the 14-day Long Beach filing instruction distinct from event-day scheduling", () => {
    const p: BusinessProfile = {
      state: "CA",
      county: "Los Angeles",
      city: "Long Beach",
      entityType: "llc",
      activities: ["food-booth"],
    };
    const find = (profile: BusinessProfile) =>
      evaluate(profile).items.find(
        (row) => row.title === "Use Long Beach’s temporary food permits for a community event",
      );
    const item = find(p);
    expect(item).toMatchObject({ jurisdiction: "city", frequency: "per_event" });
    expect(item?.description).toContain("14 days");
    expect(localizeText(item!.description, es)).toContain("14 días");
    expect(find({ ...p, inUnincorporatedArea: true })).toBeUndefined();
    expect(buildCalendar(p, range).events.find((event) => event.title === item?.title)).toBeUndefined();
  });

  it("includes Cortland hosts in occupancy registration and filing without claiming free registration", () => {
    const p: BusinessProfile = {
      state: "NY",
      county: "Cortland",
      city: "Cortland",
      entityType: "llc",
      activities: ["short-term-rental"],
    };
    const items = evaluate(p).items;
    const reg = items.find((row) => row.title === "Register for the Cortland County occupancy tax");
    const filing = items.find((row) => row.title === "File the Cortland County occupancy tax return");
    expect(reg?.description).toContain("GovOS");
    expect(reg?.cost).toMatchObject({ basis: "varies" });
    expect(reg?.url).toContain("https://www.cortlandcountyny.gov/AlertCenter.aspx?AID=63");
    expect(filing?.description).toContain("5%");
    expect(filing?.description).toContain("next county working day");
    expect(filing?.url?.[0]).toContain("/View/19917/");
    expect(localizeText(reg!.description, es)).toContain("GovOS");
    const general = { ...p, activities: ["retail"] as const };
    expect(
      evaluate({ ...general, activities: [...general.activities] }).items.find(
        (row) => row.title === reg?.title,
      ),
    ).toBeUndefined();
    expect(buildCalendar(p, range).events.some((event) => event.title === filing?.title)).toBe(true);
  });

  it("does not generate an annual Butler vendor license renewal", () => {
    const p: BusinessProfile = {
      state: "OH",
      county: "Butler",
      city: "Hamilton",
      entityType: "llc",
      activities: ["retail"],
    };
    const item = evaluate(p).items.find(
      (row) => row.jurisdiction === "county" && row.title === "Obtain a Butler County vendor license",
    );
    expect(item).toMatchObject({ frequency: "once", cost: { basis: "flat", amount: 50 } });
    expect(item?.url).toContain("https://auditor.bcohio.gov/licensing/vendor_license");
    expect(item?.description).toContain("no annual renewal fee");
    expect(buildCalendar(p, range).events.find((event) => event.title === item?.title)).toBeUndefined();
  });
});
