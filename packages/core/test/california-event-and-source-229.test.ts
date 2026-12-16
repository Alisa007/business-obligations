import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import professions from "../data/professions.json";
import nvSources from "../data/state-sources/NV.json";
import iaSources from "../data/sources/IA.json";
import flSources from "../data/sources/FL.json";

const cases = [
  [
    "El Dorado",
    "Placerville",
    "https://www.eldoradocounty.ca.gov/Public-Safety-Justice/Food-Safety/Temporary-Food-Facilities-and-Community-Events",
    "Check El Dorado County’s temporary event food permit",
  ],
  [
    "Placer",
    "Roseville",
    "https://www.placer.ca.gov/3418/Food-Vendor-Details",
    "Check Placer County’s temporary event food permit",
  ],
  [
    "Sacramento",
    "Sacramento",
    "https://emd.saccounty.gov/us/en/environmental-health/retail-food-protection-program/temporary-food-facilities.html",
    "Check Sacramento County’s temporary event food permit",
  ],
  [
    "San Bernardino",
    "San Bernardino",
    "https://ehs.sbcounty.gov/programs/food-facilities/",
    "Check San Bernardino County’s temporary event food permit",
  ],
  [
    "San Diego",
    "San Diego",
    "https://www.sandiegocounty.gov/content/sdc/deh/fhd/food/tempevents.html",
    "Check San Diego County’s temporary event food permit",
  ],
  [
    "San Luis Obispo",
    "San Luis Obispo",
    "https://www.slocounty.ca.gov/departments/slo-health/public-health/environmental-health-services/all-environmental-health-services/food-facilities-and-operations/temporary-food-facility-health-permitting",
    "Check San Luis Obispo County’s temporary event food permit",
  ],
] as const;

describe("official permit paths (batch 229)", () => {
  it.each(cases)(
    "shows %s county’s event food permit only for the relevant activity",
    (county, city, source, title) => {
      const p: BusinessProfile = { state: "CA", city, county, entityType: "llc" };
      const profile: BusinessProfile = { ...p, activities: ["food-booth"] };
      const get = (b: BusinessProfile) => evaluate(b).items.find((i) => i.title === title);
      const row = get(profile);
      expect(row).toMatchObject({
        jurisdiction: "county",
        obligationType: "food_permit",
        frequency: "per_event",
      });
      expect(row?.url).toContain(source);
      expect(get(p)).toBeUndefined();
      expect(get({ ...p, activities: ["food-truck"] })).toBeUndefined();
      expect(localizeText(row!.description, es)).not.toBe(row!.description);
      expect(
        buildCalendar(profile, { from: "2026-12-15", to: "2027-12-15" }).events.some(
          (event) => event.itemId === row?.id,
        ),
      ).toBe(false);
    },
  );
  it("links Kansas legal admissions, Nevada employer registration, Black Hawk food licensing, and Escambia property to their agencies", () => {
    expect(professions.professions.attorney.KS.url).toEqual(["https://admissions.kscourts.gov/home"]);
    expect(nvSources["labor-ac24b"]).toBe("https://detr.nv.gov/Page/UI_Information_for_Employers");
    expect(iaSources["blackhawkcount-43a80"]).toBe("https://www.bhcpublichealth.org/services/food-safety");
    expect(flSources["escpa-25872"]).toBe("https://escpa.org/tangible.aspx");
  });
});
