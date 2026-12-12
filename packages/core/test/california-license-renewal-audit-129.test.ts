import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-12";
const profile = (city: string, county: string, inUnincorporatedArea = false): BusinessProfile => ({
  city,
  county,
  inUnincorporatedArea,
  state: "CA",
  entityType: "llc",
  naics: "541611",
});
const find = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.title === title);
const events = (p: BusinessProfile) => buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events;
const localized = (title: string, text: string) => {
  expect(localizeText(title, es)).not.toBe(title);
  expect(localizeText(text, es)).not.toBe(text);
};

describe("California local license, tax-registration and renewal corrections (batch 129)", () => {
  it.each([
    [
      "Clovis",
      "Fresno",
      "Apply for a Clovis business tax certificate",
      "Renew Clovis business tax certificate",
      "March 15",
    ],
    [
      "Fort Jones",
      "Siskiyou",
      "Apply for a Fort Jones business license determination",
      "Renew a Fort Jones annual business license",
      "day licenses",
    ],
    [
      "Palmdale",
      "Los Angeles",
      "Obtain a Palmdale business license",
      "Pay Palmdale’s business license renewal tax",
      "not four quarterly payments",
    ],
    [
      "Merced",
      "Merced",
      "Apply for the Merced business license",
      "Renew a City of Merced business license in Civic Access",
      "dashboard",
    ],
  ])("separates %s startup and existing-account renewal", (city, county, initial, title, detail) => {
    const p = profile(city, county);
    const plan = planLaunch(p, { startDate: asOf });
    const setup = plan.steps.find((s) => s.item.title === initial);
    const step = plan.steps.find((s) => s.item.title === title);
    expect(setup?.phase).toBe("license");
    expect(step?.phase).toBe("operate");
    expect(step?.dependsOn).toContain(setup!.item.id);
    expect(step?.item.description).toContain(detail);
    if (city === "Clovis") {
      expect(step?.item.description).toContain("$5,000 or less");
      expect(step?.item.description).toContain("March 1");
    }
    expect(step?.item.due).toBeUndefined();
    expect(events(p).some((e) => e.title === title || e.title === initial)).toBe(false);
    localized(title, step!.item.description);
  });

  it("uses the sheriff for county-only activities without replacing the city of Orange license", () => {
    const city = profile("Orange", "Orange");
    const county = profile("North Tustin", "Orange", true);
    const title = "Check Orange County’s activity-specific licenses";
    const license = find(county, title);
    expect(license).toMatchObject({ jurisdiction: "county", kind: "prompt", frequency: "once" });
    expect(license?.url[0]).toContain("ocsheriff.gov");
    expect(find(city, title)).toBeUndefined();
    expect(
      evaluate(city, { asOf }).items.some(
        (i) => i.obligationType === "business_license" && i.jurisdiction === "city",
      ),
    ).toBe(true);
    localized(title, license!.description);
  });

  it("does not schedule January 1 for a new unincorporated Alameda County business", () => {
    const p = profile("Castro Valley", "Alameda", true);
    const title = "Obtain the Alameda County business license";
    const license = find(p, title);
    expect(license?.description).toContain("plus a second-year declaration and tax, by March 1");
    expect(license?.description).toContain("ordinary renewal is January 1");
    expect(events(p).some((e) => e.title === title)).toBe(false);
    expect(localizeText(license!.description, es)).not.toBe(license!.description);
  });

  it("shows Sacramento County's three-year general license outside city limits only", () => {
    const title = "Check Sacramento County’s general business license";
    const license = find(profile("Arden Arcade", "Sacramento", true), title);
    expect(license?.description).toContain("three years");
    expect(find(profile("Sacramento", "Sacramento"), title)).toBeUndefined();
    localized(title, license!.description);
  });

  it("shows the county's additional tobacco credential only for relevant profiles", () => {
    const title = "Obtain a Sacramento County tobacco retailer license";
    const p = profile("Arden Arcade", "Sacramento", true);
    const activity = find({ ...p, activities: ["vape-retail"] }, title);
    expect(activity?.description).toContain("each retail location");
    expect(find({ ...p, naics: "459991" }, title)).toBeDefined();
    expect(find(p, title)).toBeUndefined();
    expect(find({ ...profile("Sacramento", "Sacramento"), naics: "459991" }, title)).toBeUndefined();
    localized(title, activity!.description);
  });

  it("keeps county lodging registration separate from monthly returns", () => {
    const p = { ...profile("Arden Arcade", "Sacramento", true), activities: ["lodging"] };
    const title = "Register for Sacramento County lodging tax before opening";
    const first = find(p, title);
    expect(first).toMatchObject({ category: "registration", frequency: "once" });
    expect(first?.url[1]).toContain("tot-registration-form.pdf");
    expect(events(p).some((e) => e.title === title)).toBe(false);
    expect(
      events(p).some((e) => e.title === "File the Sacramento County transient occupancy tax return"),
    ).toBe(true);
    expect(find({ ...p, city: "Sacramento", inUnincorporatedArea: false }, title)).toBeUndefined();
    localized(title, first!.description);
  });

  it("shows Woodland's special permit and window only for sidewalk vending", () => {
    const title = "Obtain the Woodland sidewalk vending permit";
    const p = profile("Woodland", "Yolo");
    const seller = { ...p, activities: ["sidewalk-vendor"] };
    const permit = find(seller, title);
    expect(permit).toMatchObject({ category: "permit", jurisdiction: "city" });
    expect(permit?.description).toContain("90 to 30 days before expiration");
    expect(find(p, title)).toBeUndefined();
    expect(find({ ...seller, inUnincorporatedArea: true }, title)).toBeUndefined();
    localized(title, permit!.description);
  });
});
