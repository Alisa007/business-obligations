import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Alpine",
    "Markleeville",
    "https://www.alpinecountyca.gov/296/Temporary-Food-Facilities",
    "Check Alpine County’s temporary food vendor permit",
  ],
  [
    "Inyo",
    "Bishop",
    "https://www.inyocounty.us/services/environmental-health",
    "Check Inyo County’s temporary food vendor permit",
  ],
  [
    "Mariposa",
    "Mariposa",
    "https://www.mariposacounty.gov/2513/Community-Food-Events",
    "Check Mariposa County’s temporary food vendor permit",
  ],
  [
    "Modoc",
    "Alturas",
    "https://www.countyofmodoc.gov/817/Community-Event-Application",
    "Check Modoc County’s temporary food vendor permit",
  ],
  [
    "Mono",
    "Mammoth Lakes",
    "https://www.monocounty.ca.gov/1983/Community-Food-Events",
    "Check Mono County’s temporary food vendor permit",
  ],
  [
    "Plumas",
    "Portola",
    "https://plumascounty.us/341/Community-Events-Temporary-Food-Faciliti",
    "Check Plumas County’s temporary food vendor permit",
  ],
  [
    "San Benito",
    "Hollister",
    "https://hhsa.sanbenitocountyca.gov/wp-content/uploads/2015/12/TEMPORARY-FOOD-PERMIT-APPLICATION.pdf",
    "Check San Benito County’s temporary food vendor permit",
  ],
  [
    "San Joaquin",
    "Stockton",
    "https://permits.sjgov.org/Departments/Environmental-Health/Food-Program/Temporary-Events/Existing-Temporary-Event",
    "Check San Joaquin County’s temporary food vendor permit",
  ],
  [
    "Solano",
    "Fairfield",
    "https://www.solanocounty.gov/government/resource-management/environmental-health/special-events",
    "Check Solano County’s temporary food vendor permit",
  ],
  [
    "Tuolumne",
    "Sonora",
    "https://www.tuolumnecounty.ca.gov/247/Safe-Food",
    "Check Tuolumne County’s temporary food vendor permit",
  ],
] as const;
describe("California county event food permits (batch 227)", () => {
  it.each(cases)(
    "shows the %s permit only for the relevant event activity",
    (county, city, source, title) => {
      const p: BusinessProfile = { state: "CA", city, county, entityType: "llc" };
      const vendor: BusinessProfile = { ...p, activities: ["food-booth"] };
      const find = (profile: BusinessProfile) => evaluate(profile).items.find((i) => i.title === title);
      const row = find(vendor);
      expect(row).toMatchObject({
        jurisdiction: "county",
        obligationType: "food_permit",
        frequency: "per_event",
      });
      expect(row?.url).toContain(source);
      expect(find(p)).toBeUndefined();
      expect(find({ ...p, activities: ["food-truck"] })).toBeUndefined();
      expect(localizeText(row!.description, es)).not.toBe(row!.description);
      expect(
        buildCalendar(vendor, { from: "2026-12-15", to: "2027-12-15" }).events.some(
          (e) => e.itemId === row?.id,
        ),
      ).toBe(false);
    },
  );
});
