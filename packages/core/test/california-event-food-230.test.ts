import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const cases = [
  [
    "Alameda",
    "Oakland",
    "county",
    "Use Alameda County’s temporary food vendor process",
    "https://health.alamedacountyca.gov/unit/community-events-and-temporary-food-facilities/",
  ],
  [
    "Fresno",
    "Fresno",
    "county",
    "Use Fresno County’s temporary food vendor process",
    "https://www.fresnocountyca.gov/Departments/Public-Health/Environmental-Health/Consumer-Food-Program/Consumer-Food-Community-Events",
  ],
  [
    "Imperial",
    "El Centro",
    "county",
    "Use Imperial County’s temporary food vendor process",
    "https://www.icphd.org/environmental-health/food/temporary-food-facilities",
  ],
  [
    "Orange",
    "Santa Ana",
    "county",
    "Use Orange County’s temporary food vendor process",
    "https://www.ochealthinfo.com/services-programs/environmental-health/food-safety-programs/food-booths-temporary-food-facilities",
  ],
  [
    "San Francisco",
    "San Francisco",
    "county",
    "Use San Francisco’s temporary event food vendor process",
    "https://www.sf.gov/sell-food-at-special-events",
  ],
  [
    "Santa Barbara",
    "Santa Barbara",
    "county",
    "Use Santa Barbara County’s temporary food vendor process",
    "https://www.santabarbaracounty.gov/ch-temporary-food-facility",
  ],
  [
    "Santa Clara",
    "San Jose",
    "county",
    "Use Santa Clara County’s temporary food vendor process",
    "https://files.santaclaracounty.gov/migrated/TE_Requirements.pdf?VersionId=IEWim2PhmY9tJcoVg35K_FOeBNCUm5.e",
  ],
  [
    "Stanislaus",
    "Modesto",
    "county",
    "Use Stanislaus County’s temporary food vendor process",
    "https://www.stancounty.com/er/forms-contents.shtm",
  ],
  [
    "Tulare",
    "Visalia",
    "county",
    "Use Tulare County’s temporary food vendor process",
    "https://tularecountyeh.org/eh/our-services/food/temporary-food-events",
  ],
  [
    "Alameda",
    "Berkeley",
    "city",
    "Use Berkeley’s city permit for a temporary food booth",
    "https://berkeleyca.gov/doing-business/operating-berkeley/operational-permits-businesses/food-service/temporary-food-booths",
  ],
] as const;

describe("California public event food (batch 230)", () => {
  it.each(cases)(
    "shows only relevant food-booth guidance for %s / %s",
    (county, city, jurisdiction, title, source) => {
      const base: BusinessProfile = { state: "CA", city, county, entityType: "llc" };
      const profile: BusinessProfile = { ...base, activities: ["food-booth"] };
      const find = (p: BusinessProfile) => evaluate(p).items.find((rule) => rule.title === title);
      const row = find(profile);
      expect(row).toMatchObject({ jurisdiction, obligationType: "food_permit", frequency: "per_event" });
      expect(row?.url).toContain(source);
      expect(find(base)).toBeUndefined();
      expect(find({ ...base, activities: ["food-truck"] })).toBeUndefined();
      expect(localizeText(row!.description, es)).not.toBe(row!.description);
      expect(
        buildCalendar(profile, { from: "2026-12-15", to: "2027-12-15" }).events.some(
          (event) => event.itemId === row?.id,
        ),
      ).toBe(false);
    },
  );

  it("routes Berkeley events to the city, not the county, without treating postal addresses as city limits", () => {
    const p: BusinessProfile = {
      state: "CA",
      city: "Berkeley",
      county: "Alameda",
      entityType: "llc",
      activities: ["food-booth"],
    };
    const vendorUrls = (profile: BusinessProfile) =>
      evaluate(profile)
        .items.filter((x) => x.category === "permit")
        .flatMap((x) => x.url ?? []);
    const countyUrl = cases[0][4];
    const cityUrl = cases[9][4];
    expect(vendorUrls(p)).toContain(cityUrl);
    expect(vendorUrls(p)).not.toContain(countyUrl);
    const outside = { ...p, inUnincorporatedArea: true };
    expect(vendorUrls(outside)).toContain(countyUrl);
    expect(vendorUrls(outside)).not.toContain(cityUrl);
  });
});
