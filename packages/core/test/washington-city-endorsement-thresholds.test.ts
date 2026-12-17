import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localize, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const asOf = "2026-12-17";
const title = "Get or renew your city business license";
const cases = [
  ["Lacey", "Thurston", "lacey", /\$25.*\$10 to renew.*\$10,000.*no city fee.*nonprofits based outside/],
  ["Mercer Island", "King", "mercer-island", /\$30.*\$4,000.*no city fee/],
  [
    "Centralia",
    "Lewis",
    "centralia",
    /\$75.*nonprofits and home businesses.*\$4,000.*no general endorsement/,
  ],
  ["Camas", "Clark", "camas", /\$50.*still need the endorsement.*\$4,000.*no city fee/],
  ["Walla Walla", "Walla Walla", "walla-walla", /\$50.*\$5,000.*no city fee/],
  [
    "East Wenatchee",
    "Douglas",
    "east-wenatchee",
    /\$75.*\$102.*\$160.*\$224.*\$370.*\$565.*part-time.*\$4,000/,
  ],
  ["Port Orchard", "Kitsap", "port-orchard", /\$35.*\$4,000.*no city fee.*separately/],
  ["Chehalis", "Lewis", "chehalis", /\$50.*\$20.*\$4,000.*no city fee/],
  ["Airway Heights", "Spokane", "airway-heights", /\$50.*nine.*\$100.*ten.*\$4,000.*no general endorsement/],
  ["Anacortes", "Skagit", "anacortes", /\$40.*\$4,000.*no general endorsement.*registered with the state/],
  ["Tumwater", "Thurston", "tumwater", "$20"],
  ["Sequim", "Clallam", "sequim", "$56"],
  ["Snohomish", "Snohomish", "snohomish", "$425"],
  ["Aberdeen", "Grays Harbor", "aberdeen", "$100"],
  ["Ellensburg", "Kittitas", "ellensburg", "$200"],
  ["Ferndale", "Whatcom", "ferndale", "$136"],
  ["Washougal", "Clark", "washougal", "$50"],
  ["Battle Ground", "Clark", "battle-ground", "$121"],
  ["Arlington", "Snohomish", "arlington", "$60"],
  ["Oak Harbor", "Island", "oak-harbor", "$250"],
  ["Port Angeles", "Clallam", "port-angeles", "$190"],
  ["Cheney", "Spokane", "cheney", "$30"],
  ["DuPont", "Pierce", "dupont", "$20"],
  ["Monroe", "Snohomish", "monroe", "$50"],
  ["Mountlake Terrace", "Snohomish", "mountlake-terrace", "$675"],
  ["Orting", "Pierce", "orting", "$10,000"],
  ["Sedro-Woolley", "Skagit", "sedro-woolley", "$35"],
  ["Snoqualmie", "King", "snoqualmie", "$500"],
  ["Sumner", "Pierce", "sumner", "$50"],
] as const;
const profile = (city: string, county: string): BusinessProfile => ({
  state: "WA",
  city,
  county,
  entityType: "llc",
});

describe("Washington local endorsement thresholds and routes", () => {
  it.each(cases)(
    "uses verified local details and the assigned expiration in %s",
    (city, county, slug, details) => {
      const p = profile(city, county);
      const result = evaluate(p, { asOf });
      const rows = result.items.filter((i) => i.title === title);
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({
        authority: `City of ${city}`,
        frequency: "annual",
        url: expect.arrayContaining([`https://dor.wa.gov/manage-business/city-endorsements/${slug}`]),
        description:
          typeof details === "string" ? expect.stringContaining(details) : expect.stringMatching(details),
      });
      expect(rows[0]?.nextDue).toBeUndefined();
      expect(result.items.some((i) => i.ruleId === "local.business-license")).toBe(false);
      expect(planLaunch(p, { startDate: asOf }).steps.some((s) => s.item.title === title)).toBe(true);
      expect(buildCalendar(p, { from: asOf, to: "2027-12-31" }).events.some((i) => i.title === title)).toBe(
        false,
      );
      const translated = localize(result, es).items.find(
        (i) => i.title === "Obtenga o renueve su licencia municipal",
      );
      expect(translated?.description).toContain("Use My DOR y renueve antes del vencimiento indicado.");
      expect(translated?.description).not.toContain("listed expiration");
      if (typeof details === "string") {
        expect(translated?.description).toContain(details);
      }
      expect(
        evaluate({ ...p, inUnincorporatedArea: true }, { asOf }).items.some((i) => i.title === title),
      ).toBe(false);
    },
  );

  it("does not substitute East Wenatchee's endorsement for Wenatchee's", () => {
    const result = evaluate(profile("Wenatchee", "Chelan"), { asOf });
    expect(result.items.find((i) => i.title === title)?.url).toEqual([
      "https://dor.wa.gov/manage-business/city-endorsements/wenatchee",
    ]);
  });
  it("routes Des Moines to FileLocal with January renewal and free outside registration", () => {
    const p = profile("Des Moines", "King");
    const result = evaluate(p, { asOf });
    const item = result.items.find((i) => i.title === title);
    expect(item?.url?.[0]).toBe("https://www.desmoineswa.gov/240/Business-Licenses");
    expect(item?.description).toMatch(/FileLocal.*January 31.*\$100.*\$140.*\$4,000.*free registration/);
    expect(item?.nextDue).toBeUndefined();
    expect(planLaunch(p, { startDate: asOf }).steps.some((s) => s.item.title === title)).toBe(true);
    expect(
      localize(result, es).items.find((i) => i.title === "Obtenga o renueve su licencia municipal")
        ?.description,
    ).toContain("31 de enero");
    expect(buildCalendar(p, { from: asOf, to: "2027-12-31" }).events.some((i) => i.title === title)).toBe(
      false,
    );
    expect(
      evaluate({ ...p, inUnincorporatedArea: true }, { asOf }).items.some((i) => i.title === title),
    ).toBe(false);
  });
});
