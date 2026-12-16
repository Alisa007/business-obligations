import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const cases = [
  [
    "Berkeley",
    "Alameda",
    "berkeley-mobile-food-fire",
    "food-truck",
    "Check Berkeley’s operational fire permit for food preparation vehicles",
    "https://berkeleyca.gov/sites/default/files/documents/2025-12-02%20Item%2040%20Adoption%20of%20the%202025%20California%20Fire.pdf#page=5",
    "permit",
  ],
  [
    "Los Angeles",
    "Los Angeles",
    "los-angeles-temporary-cooking-fire",
    "temporary-food-facility",
    "Check LAFD’s special permit for temporary cooking",
    "https://lafd.org/fire-prevention/public-assemblage",
    "permit",
  ],
  [
    "San Francisco",
    "San Francisco",
    "san-francisco-mobile-food-cart-fire",
    "food-cart",
    "Check San Francisco’s fire permit for an equipped mobile food cart",
    "https://sf-fire.org/media/3919/download?inline=#page=9",
    "permit",
  ],
  [
    "San Francisco",
    "San Francisco",
    "san-francisco-outdoor-cooking-fire",
    "temporary-food-facility",
    "Check San Francisco Fire’s event permit for outdoor cooking",
    "https://sf-fire.org/media/4069#page=1",
    "permit",
  ],
  [
    "Sacramento",
    "Sacramento",
    "sacramento-event-tent-fire",
    "temporary-event-tent",
    "Check Sacramento Fire’s permit for event tents and canopies",
    "https://www.cityofsacramento.gov/content/dam/portal/fire/fire-prevention/prevention-documents/fire-permits/forms/SFD-FP-Special-Event-Guide.pdf#page=9",
    "permit",
  ],
  [
    "Sacramento",
    "Sacramento",
    "sacramento-temporary-cooking-fire-inspection",
    "temporary-food-facility",
    "Prepare for Sacramento Fire’s inspection of event food vendors",
    "https://www.cityofsacramento.gov/content/dam/portal/fire/fire-prevention/prevention-documents/fire-permits/forms/SFD-FP-Special-Event-Guide.pdf#page=4",
    "permit",
  ],
  [
    "Santa Monica",
    "Los Angeles",
    "santa-monica-event-fire-safety-officer",
    "special-event",
    "Check Santa Monica’s Fire Safety Officer and event permit process",
    "https://www.santamonica.gov/process-explainers/how-to-request-a-fire-safety-officer",
    "permit",
  ],
  [
    "Visalia",
    "Tulare",
    "visalia-event-cooking-fire-inspection",
    "temporary-food-facility",
    "Check whether Visalia Fire must inspect on-site food preparation",
    "https://www.visalia.gov/221/Special-Events",
    "permit",
  ],
  [
    "San Diego",
    "San Diego",
    "san-diego-kitchen-suppression-fire",
    "commercial-cooking",
    "Check San Diego’s construction fire permit for kitchen suppression",
    "https://www.sandiego.gov/development-services/permits/fire-permit",
    "permit",
  ],
  [
    "Long Beach",
    "Los Angeles",
    "long-beach-event-tent-fire",
    "temporary-event-tent",
    "Check Long Beach Fire’s permit for temporary event tents",
    "https://www.longbeach.gov/globalassets/special-events--filming/media-library/documents/special-events/application-and-forms/lbfd-tent-requirements",
    "permit",
  ],
] as const;
const asOf = "2026-12-15";
const range = { from: asOf, to: "2027-12-31" };

it.each(cases)(
  "provides %s's scoped Fire Department route (%s)",
  (city, county, key, activity, title, source, category) => {
    const profile: BusinessProfile = { state: "CA", city, county, entityType: "llc", activities: [activity] };
    const lookup = (p: BusinessProfile) => evaluate(p, { asOf }).items.find((item) => item.title === title);
    const item = lookup({ ...profile, isFormed: true });
    expect(item).toMatchObject({ category, jurisdiction: "city", frequency: "per_event" });
    expect(item?.ruleId, key).toBe("local.seeded-city");
    expect(item?.url).toContain(source);
    expect(item?.nextDue).toBeUndefined();
    expect(localizeText(item!.title, es)).not.toBe(title);
    expect(localizeText(item!.description, es)).not.toBe(item!.description);
    expect(lookup({ ...profile, activities: [] })).toBeUndefined();
    expect(lookup({ ...profile, inUnincorporatedArea: true })).toBeUndefined();
    expect(lookup({ ...profile, activities: ["restaurant"] })).toBeUndefined();
    expect(planLaunch(profile, { startDate: asOf }).steps.some((step) => step.item.title === title)).toBe(
      true,
    );
    expect(buildCalendar(profile, range).events.some((event) => event.title === title)).toBe(false);
    const all = evaluate(profile, { asOf }).items;
    if (city !== "Santa Monica") {
      expect(all.some((row) => row.title === `Check the ${city} fire prevention rules`)).toBe(false);
    }
  },
);

it("keeps the two San Francisco cooking contexts and the two Sacramento event processes separate", () => {
  const read = (city: "San Francisco" | "Sacramento", activities: BusinessProfile["activities"]) =>
    evaluate({ state: "CA", city, county: city, entityType: "llc", activities }, { asOf }).items;
  const cart = read("San Francisco", ["food-cart"]);
  expect(cart.some((x) => x.title === cases[2][4])).toBe(true);
  expect(cart.some((x) => x.title === cases[3][4])).toBe(false);
  const sac = read("Sacramento", ["temporary-event-tent"]);
  expect(sac.some((x) => x.title === cases[4][4])).toBe(true);
  expect(sac.some((x) => x.title === cases[5][4])).toBe(false);
});
