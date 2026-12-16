import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const venues = [
  [
    "Los Angeles",
    "Los Angeles",
    "place-of-assembly",
    "Check Los Angeles’s fire permit for a public assembly venue",
    "December 31",
    "https://lafd.org/operational-fire-permits",
    true,
  ],
  [
    "Berkeley",
    "Alameda",
    "place-of-assembly",
    "Check Berkeley Fire’s permit for an assembly occupancy",
    "site or floor plans",
    "https://berkeleyca.gov/construction-development/permits-design-parameters/permit-types/fire-permits",
    true,
  ],
  [
    "San Francisco",
    "San Francisco",
    "place-of-assembly",
    "Check San Francisco’s Place of Assembly permit",
    "50 or more",
    "https://www.sf.gov/get-place-entertainment-permit-your-business",
    true,
  ],
  [
    "Sacramento",
    "Sacramento",
    "place-of-assembly",
    "Check Sacramento Fire’s operational permit for an assembly venue",
    "permit inspection",
    "https://www.cityofsacramento.gov/fire/fire-prevention/fire-permits",
    true,
  ],
  [
    "Carlsbad",
    "San Diego",
    "temporary-event-tent",
    "Check Carlsbad’s fire permit for temporary event tents",
    "400 square feet",
    "https://www.carlsbadca.gov/departments/community-development/permit-center/private-property-events",
    true,
  ],
  [
    "Visalia",
    "Tulare",
    "place-of-assembly",
    "Check Visalia’s annual operational fire permit for an assembly venue",
    "$82 per operational permit",
    "https://www.visalia.gov/327/Inspection-Services-and-State-Mandates",
    true,
  ],
  [
    "San Diego",
    "San Diego",
    "place-of-assembly",
    "Check San Diego’s public assembly permit and annual inspections",
    "50 or more",
    "https://www.sandiego.gov/fire/community-risk-reduction/inspection-services",
    true,
  ],
  [
    "San Jose",
    "Santa Clara",
    "place-of-assembly",
    "Check San José Fire’s annual permit for public assembly buildings",
    "annual operational",
    "https://www.sanjoseca.gov/your-government/departments-offices/fire-department/fire-prevention-permits/operational-annual-permits",
    true,
  ],
  [
    "Santa Monica",
    "Los Angeles",
    "place-of-assembly",
    "Check Santa Monica’s annual fire permit for a public assembly venue",
    "annual Fire Prevention inspection",
    "https://www.santamonica.gov/process-explainers/how-to-submit-an-annual-fire-permit",
    true,
  ],
] as const;
const range = { from: "2027-01-01", to: "2027-12-31" };
/** The cities whose general prompt names what their fire department permits. */
const cityPrompts: Record<string, string> = {
  "Los Angeles": "Check whether LAFD requires a fire permit for your business",
  Berkeley: "Check whether your activities need a Berkeley fire permit",
  "San Francisco": "Check whether your activities need a San Francisco fire permit",
  Sacramento: "Check whether your business needs a Sacramento operational fire permit",
  Carlsbad: "Check whether your premises or project needs a Carlsbad fire permit",
  Visalia: "Check whether your business needs a Visalia operational fire permit",
};

describe("California city fire permit and tax guidance", () => {
  it.each(venues)(
    "provides the %s activity-specific municipal route",
    (city, county, activity, title, detail, url, hasFallback) => {
      const base: BusinessProfile = { state: "CA", city, county, entityType: "llc" };
      const p: BusinessProfile = { ...base, activities: [activity] };
      const find = (profile: BusinessProfile) => evaluate(profile).items.find((i) => i.title === title);
      const fallback = (profile: BusinessProfile) =>
        evaluate(profile).items.find(
          (i) => i.title === (cityPrompts[city] ?? "Check the " + city + " fire prevention rules"),
        );
      const x = find(p);
      expect(x).toMatchObject({
        jurisdiction: "city",
        obligationType: "fire_permit",
        frequency: "per_event",
      });
      expect(x?.description).toContain(detail);
      expect(x?.url).toContain(url);
      expect(localizeText(x!.description, es)).not.toBe(x!.description);
      expect(find(base)).toBeUndefined();
      expect(find({ ...p, inUnincorporatedArea: true })).toBeUndefined();
      expect(buildCalendar(p, range).events.some((e) => e.title === title)).toBe(false);
      if (hasFallback) {
        expect(fallback(base)).toBeDefined();
        expect(fallback(p)).toBeUndefined();
      }
    },
  );

  it.each(Object.entries(cityPrompts))(
    "tells a %s business what its fire department permits, without saying every business needs one",
    (city, title) => {
      const county = venues.find(([name]) => name === city)![1];
      const prompt = evaluate({ state: "CA", city, county, entityType: "llc" }).items.find(
        (i) => i.title === title,
      );
      expect(prompt?.description).toContain("Not every business needs one.");
      expect(localizeText(prompt!.description, es)).toContain("No todos los negocios lo necesitan.");
    },
  );

  it("includes the SB 122 eligibility window in the generic California tax guidance", () => {
    const p: BusinessProfile = {
      state: "CA",
      city: "Sacramento",
      county: "Sacramento",
      entityType: "llc",
      isFormed: true,
    };
    const x = evaluate(p).items.find((i) => i.ruleId === "state.entity-tax" && i.state === "CA");
    expect(x?.description).toContain(
      "$400 for an eligible first taxable year beginning in 2027, 2028 or 2029",
    );
    expect(x?.description).toContain("LLCs not taxed as corporations");
    expect(x?.url).toContain("https://www.ftb.ca.gov/forms/whats-new.html");
    expect(localizeText(x!.description, es)).toContain("primer ejercicio fiscal elegible");
  });
});
