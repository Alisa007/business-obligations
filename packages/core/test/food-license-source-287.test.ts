import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, planLaunch, toICS, type BusinessProfile } from "../src";

import { es } from "../src/locales/es";

const delegated = "Black Hawk County Public Health";
const state = "Iowa Department of Inspections, Appeals, and Licensing";
const delegatedUrl = "https://www.bhcpublichealth.org/resources/how-to-open-a-new-food-establishment";
const stateUrl = "https://dial.iowa.gov/licenses/food-establishments-hotels/food-service-establishments";
const jurisdiction =
  "https://dial.iowa.gov/licenses/food-establishments-hotels/food-inspection-jurisdictions";
const perry = "https://health.perrycountyohio.gov";
const cases = [
  ["IA", "Bremer", "Waverly", delegated, delegatedUrl],
  ["IA", "Buchanan", "Independence", delegated, delegatedUrl],
  ["IA", "Fayette", "West Union", delegated, delegatedUrl],
  ["IA", "Grundy", "Grundy Center", delegated, delegatedUrl],
  ["IA", "Crawford", "Denison", state, stateUrl],
  ["IA", "Jackson", "Maquoketa", state, stateUrl],
  ["IA", "Jasper", "Newton", state, stateUrl],
  ["IA", "Marion", "Knoxville", state, stateUrl],
  ["IA", "Page", "Clarinda", state, stateUrl],
  ["OH", "Perry", "New Lexington", "Perry County Health Department", `${perry}/food-service-operations/`],
];

it.each(cases)(
  "routes a %s fixed food business in %s to its actual licensor",
  (state, county, city, authority, source) => {
    const asOf = "2026-12-16";
    const profile: BusinessProfile = {
      state,
      county,
      city,
      entityType: "llc",
      naics: "722511",
      inUnincorporatedArea: true,
      activities: ["food-service"],
    };
    const title =
      state === "IA"
        ? `Obtain and renew a ${county} County food establishment license`
        : "Obtain and renew a Perry County food license";
    const result = evaluate({ ...profile, isFormed: true }, { asOf });
    const item = result.items.find((item) => item.title === title);
    const companion =
      state === "IA" ? jurisdiction : "https://codes.ohio.gov/ohio-administrative-code/chapter-3701-21";
    expect(item?.authority).toBe(authority);
    expect(item?.url).toEqual(
      state === "OH"
        ? [
            source,
            companion,
            "https://codes.ohio.gov/ohio-revised-code/section-3717.43",
            "https://codes.ohio.gov/ohio-revised-code/section-3717.23",
          ]
        : [source, companion],
    );
    const localized = localize(result, es).items.find((entry) => entry.id === item?.id);
    expect(localized?.title).toMatch(/^Obtener y renovar/);
    expect(localized?.description).not.toEqual(item?.description);
    expect(localized?.url).toEqual(item?.url);
    expect(
      planLaunch(profile, { startDate: asOf }).steps.find((step) => step.item.title === title)?.item.url,
    ).toEqual(item?.url);
    const unrelated = evaluate({ ...profile, activities: [], naics: "541611", isFormed: true }, { asOf });
    expect(unrelated.items.some((item) => item.title === title)).toBe(false);
    if (state === "OH") {
      const { events } = buildCalendar({ ...profile, isFormed: true }, { from: asOf, to: "2028-01-01" });
      expect(events.find((event) => event.title === title)?.date).toBe("2027-03-01");
      expect(toICS(events)).not.toContain(`${perry}/food-safety`);
    }
  },
);
