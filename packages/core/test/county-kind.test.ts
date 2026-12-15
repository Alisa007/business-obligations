import { describe, expect, it } from "vitest";
import { evaluate } from "../src";
import { COUNTIES } from "../src/data/counties";
import { countyLabel } from "../src/names";

// A county's name carries its kind in the text it appears in: "Travis County", "Caddo Parish", "City of Colonial Heights".
const DOUBLE_KIND =
  /(?:Parish|Borough|Census Area|Municipality|Region|Regional|\)) County\b|\bCounty (?:Parish|Borough)\b|\bCounty County\b/;

describe("countyLabel", () => {
  it.each([
    ["Travis", "TX", "Travis County"],
    ["Travis County", "TX", "Travis County"],
    ["Oglala Lakota County", "SD", "Oglala Lakota County"],
    ["Acadia", "LA", "Acadia Parish"],
    ["Caddo Parish", "LA", "Caddo Parish"],
    ["Juneau City and Borough", "AK", "Juneau City and Borough"],
    ["City and Borough of Wrangell", "AK", "City and Borough of Wrangell"],
    ["Anchorage Municipality", "AK", "Anchorage Municipality"],
    ["Denali", "AK", "Denali Borough"],
    ["Bethel Census Area", "AK", "Bethel Census Area"],
    ["Dillingham (CA)", "AK", "Dillingham Census Area"],
    ["Kusilvak", "AK", "Kusilvak Census Area"],
    ["Colonial Heights (city)", "VA", "City of Colonial Heights"],
    ["Carson City (city)", "NV", "Carson City"],
    ["Baltimore (city)", "MD", "City of Baltimore"],
    ["Fairfax", "VA", "Fairfax County"],
    ["Charles City", "VA", "Charles City County"],
    ["Fairfield", "CT", "Fairfield County"],
    ["New Haven", "CT", "New Haven County"],
    ["Capitol Region", "CT", "Capitol Region"],
    ["Naugatuck Valley", "CT", "Naugatuck Valley Planning Region"],
    ["District of Columbia", "DC", "District of Columbia"],
  ])("names %s (%s) as %s", (name, state, label) => {
    expect(countyLabel(name, state)).toBe(label);
  });
});

describe("places that are not counties", () => {
  it("have balanced names", () => {
    const bad = Object.entries(COUNTIES).flatMap(([state, places]) =>
      places
        .map((p) => p.county)
        .filter((name) => (name.match(/\(/g) ?? []).length !== (name.match(/\)/g) ?? []).length)
        .map((name) => `${state} ${name}`),
    );
    expect(bad).toEqual([]);
  });

  it("never get a kind twice in the text of their items", () => {
    const bad: string[] = [];
    for (const [state, places] of Object.entries(COUNTIES)) {
      for (const place of places) {
        for (const item of place.items) {
          for (const text of [item.title, item.authority, item.description]) {
            if (DOUBLE_KIND.test(text)) {
              bad.push(`${state} ${place.county}: ${text.slice(0, 100)}`);
            }
          }
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it.each([
    ["LA", "Caddo Parish"],
    ["LA", "Acadia"],
    ["AK", "Juneau City and Borough"],
    ["AK", "Denali"],
    ["VA", "Colonial Heights (city)"],
    ["MD", "Baltimore (city)"],
    ["MO", "St. Louis (city)"],
    ["NV", "Carson City (city)"],
    ["CT", "Capitol Region"],
    ["DC", "District of Columbia"],
  ])("get no double kind in generated text: %s %s", (state, county) => {
    const { items } = evaluate({
      state,
      entityType: "llc",
      zip: "10001",
      city: "X",
      county,
      activities: ["food-service"],
    });
    const bad = items
      .flatMap((i) => [i.title, i.authority, i.description])
      .filter((t) => DOUBLE_KIND.test(t));
    expect(bad).toEqual([]);
  });
});
