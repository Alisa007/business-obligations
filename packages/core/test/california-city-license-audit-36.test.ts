import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";

const cases = [
  ["Hillsborough", "San Mateo"],
  ["La Habra Heights", "Los Angeles"],
  ["Livingston", "Merced"],
  ["Palos Verdes Estates", "Los Angeles"],
  ["Rolling Hills Estates", "Los Angeles"],
  ["San Joaquin", "Fresno"],
  ["Tiburon", "Marin"],
] as const;

const p = (city: string, county: string, inUnincorporatedArea?: boolean): BusinessProfile => ({
  state: "CA",
  city,
  county,
  inUnincorporatedArea,
  entityType: "llc",
});
const plan = (profile: BusinessProfile) => evaluate(profile, { asOf: "2026-12-11" }).items;
const seeded = (profile: BusinessProfile) =>
  plan(profile).find((it) => it.ruleId === "local.seeded-city" && it.obligationType === "business_license");
const generic = (profile: BusinessProfile) =>
  plan(profile).find((it) => it.ruleId === "local.business-license");

describe("California city licensing boundaries and renewal windows", () => {
  it.each(cases)("shows one verified city license route for %s", (city, county) => {
    const cityProfile = p(city, county);
    expect(seeded(cityProfile)).toMatchObject({
      jurisdiction: "city",
      provenance: {
        checkedOn: expect.toSatisfy(
          (on: string) => on >= (city === "Palos Verdes Estates" ? "2026-12-11" : "2026-12-10"),
        ),
      },
    });
    expect(seeded(cityProfile)?.kind).not.toBe("prompt");
    expect(generic(cityProfile)).toBeUndefined();
    expect(seeded(p(city, county, true))).toBeUndefined();
  });

  it("marks Laguna Woods fixed-commercial-site registration as conditional, not universal", () => {
    const profile = p("Laguna Woods", "Orange");
    expect(seeded(profile)).toMatchObject({ kind: "prompt" });
    expect(seeded(profile)?.description).toContain("fixed commercial location");
    expect(seeded(profile)?.description).toContain("annually each September");
    expect(generic(profile)).toBeDefined();
    expect(
      buildCalendar(profile, { from: "2027-01-01", to: "2027-12-31" }).events.some(
        (event) => event.title === seeded(profile)?.title,
      ),
    ).toBe(false);
  });

  it("removes the generic Moraga city license check without assuming a county exemption", () => {
    expect(generic(p("Moraga", "Contra Costa", false))).toBeUndefined();
    const outside = p("Moraga", "Contra Costa", true);
    expect(generic(outside)).toBeUndefined();
    expect(
      plan(outside).find(
        (it) => it.ruleId === "local.seeded-county" && it.obligationType === "business_license",
      ),
    ).toMatchObject({
      jurisdiction: "county",
      title: "Obtain the Contra Costa County business license",
    });
  });

  it("does not confuse Nevada County's general-license policy with Nevada City's license", () => {
    expect(generic(p("Nevada City", "Nevada", true))).toBeUndefined();
    expect(seeded(p("Nevada City", "Nevada", false))?.title).toContain("Nevada City business license");
  });

  it("distinguishes expiry from the late-fee cutoff for annual Rolling Hills Estates renewals", () => {
    const item = seeded(p("Rolling Hills Estates", "Los Angeles"));
    expect(item?.description).toContain("December 31 is the expiration date");
    expect(item?.description).toContain("January 31 is the city's cutoff");
  });

  it("does not mistake the Livingston delinquency date for the ordinary annual payment date", () => {
    const item = seeded(p("Livingston", "Merced"));
    expect(item?.description).toContain("July 1 is the payment due date");
    expect(item?.description).toContain("delinquent after July 15");
  });
});
