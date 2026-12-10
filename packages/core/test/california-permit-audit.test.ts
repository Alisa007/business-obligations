import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, toICS, type BusinessProfile } from "../src";

const base: BusinessProfile = {
  entityType: "llc",
  state: "CA",
  city: "Los Angeles",
  county: "Los Angeles",
  zip: "90012",
};
const schedule = { from: "2027-01-01", to: "2027-12-31" };
const run = (extra: Partial<BusinessProfile> = {}) =>
  evaluate({ ...base, ...extra }, { asOf: schedule.from });

describe("California permit and license auditing", () => {
  it("checks a new occupancy certificate without duplicating the Ontario step", () => {
    const sd = run({ city: "San Diego", county: "San Diego", zip: "92101" });
    const occupancy = sd.items.find((i) => i.ruleId === "local.certificate-of-occupancy");
    expect(occupancy?.kind).toBe("prompt");
    expect(occupancy?.description).toContain("change of tenant or owner");
    const ont = run({ city: "Ontario", county: "San Bernardino", zip: "91762" });
    expect(ont.items.filter((i) => i.title.includes("certificate of occupancy"))).toHaveLength(1);
  });

  it("only shows a conditional sign check and keeps specific San Diego exemptions", () => {
    const sanDiego = { city: "San Diego", county: "San Diego", zip: "92101" };
    const hits = run({ ...sanDiego, hasSignage: true }).items.filter((i) => /sign permit/i.test(i.title));
    expect(hits).toHaveLength(1);
    expect(hits[0]?.kind).toBe("prompt");
    expect(hits[0]?.description).toContain("12 square feet");
    expect(run(sanDiego).items.some((i) => /sign permit/i.test(i.title))).toBe(false);
    expect(run({ hasSignage: true }).items.find((i) => i.ruleId === "local.sign-permit")?.kind).toBe(
      "prompt",
    );
  });

  it.each([
    [{ city: "Roseville", county: "Placer", zip: "95678" }, "Renew Roseville business license", "2027-01-01"],
    [{ city: "Ventura", county: "Ventura", zip: "93001" }, "Renew Ventura business license", "2027-07-01"],
  ])("exports the statutory renewal for %o", (location, title, expected) => {
    const { events } = buildCalendar({ ...base, ...location }, schedule);
    expect(events.filter((e) => e.title === title).map((e) => e.date)).toEqual([expected]);
    expect(toICS(events)).toContain("DTSTART;VALUE=DATE:" + expected.replaceAll("-", ""));
  });

  it("separates Ontario's city license and state permit, without making up a fixed renewal date", () => {
    const step = run({ city: "Ontario", county: "San Bernardino", zip: "91762" }).items.find(
      (i) => i.title === "Obtain and renew an Ontario business license",
    );
    expect(step?.description).toContain("CDTFA listing the Ontario business address");
    expect(step?.description).toContain("date the business started in Ontario");
    expect(step?.nextDue).toBeUndefined();
  });

  it("does not assign the November 1 regulatory-license date to every Inglewood business", () => {
    const loc = { city: "Inglewood", county: "Los Angeles", zip: "90301" };
    const result = run(loc);
    const general = result.items.find((i) => i.title.includes("Inglewood business tax certificate"));
    const special = result.items.find((i) => i.title.includes("Inglewood regulatory business license"));
    expect(general?.description).toMatch(/January 1.*January 31.*last day of February/);
    expect(special).toMatchObject({ kind: "prompt", frequency: "ongoing" });
    expect(special?.nextDue).toBeUndefined();
  });

  it.each([
    ["Long Beach", "90802", "Long Beach Bureau of Environmental Health"],
    ["Pasadena", "91101", "Pasadena Public Health Department"],
    ["Vernon", "90058", "Vernon Environmental Health Department"],
  ])("uses %s's own health department for a retail food facility", (city, zip, authority) => {
    const result = run({ city, zip, naics: "722511" });
    const permits = result.items.filter((i) => /food.*health permit/i.test(i.title));
    expect(permits.map((i) => i.authority)).toEqual([authority]);
    expect(permits[0]?.jurisdiction).toBe("city");
    expect(run({ naics: "722511" }).items.some((i) => i.title.includes("Los Angeles County food"))).toBe(
      true,
    );
  });

  it("requires positive home-cottage facts rather than a storefront bakery NAICS code", () => {
    expect(run({ naics: "311811" }).items.some((i) => /cottage food/i.test(i.title))).toBe(false);
    const home = run({ homeBased: true, foodService: true, activities: ["cottage_food"] });
    const check = home.items.find((i) => i.ruleId === "industry.california-home-food");
    expect(check?.description).toMatch(/Class A.*direct sales.*Class B.*indirect sales/);
    expect(home.items.some((i) => i.title === "Complete the cottage food operator training")).toBe(true);
    expect(home.items.some((i) => i.title === "Label cottage food products as state guidance requires")).toBe(
      true,
    );
  });

  it("routes a home meal operation to the opt-in MEHKO pathway instead of the standard restaurant permit", () => {
    const result = run({ naics: "722511", homeBased: true, foodService: true });
    const home = result.items.find((i) => i.ruleId === "industry.california-home-food");
    expect(home?.description).toContain("jurisdictions that have opted in");
    expect(home?.url.some((u) => u.startsWith("https://publichealth.lacounty.gov/"))).toBe(true);
    expect(result.items.some((i) => /food.*health permit/i.test(i.title))).toBe(false);
    const pasadena = run({ city: "Pasadena", zip: "91101", industry: "restaurant", homeBased: true });
    expect(pasadena.items.find((i) => i.ruleId === "industry.california-home-food")?.url).toHaveLength(1);
  });

  it("checks industrial license documentation without inferring stormwater coverage or a calendar date", () => {
    const a = run({ naics: "332710" }).items.find(
      (i) => i.ruleId === "industry.california-industrial-stormwater-license",
    );
    expect(a?.kind).toBe("prompt");
    expect(a?.description).toMatch(/SIC code.*WDID/);
    expect(a?.nextDue).toBeUndefined();
    expect(run({ naics: "541110" }).items.some((i) => i.id === a?.id)).toBe(false);
  });
});
