import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const range = { from: "2026-12-15", to: "2027-12-15" };

describe("California filing and permit guidance batch 233", () => {
  it.each([
    ["San Pablo", "Contra Costa", "license", "Obtain and renew a San Pablo business license", "$154.34"],
    [
      "Rancho Palos Verdes",
      "Los Angeles",
      "filing",
      "Submit the Rancho Palos Verdes business license renewal application",
      "3.7%",
    ],
    ["Burbank", "Los Angeles", "filing", "File Burbank’s monthly hotel lodging tax return", "12%"],
    [
      "Culver City",
      "Los Angeles",
      "filing",
      "Check Culver City’s hotel lodging tax filing period",
      "March 1, 2028",
    ],
    ["Pleasanton", "Alameda", "filing", "Check Pleasanton’s quarterly city hotel tax filing", "July 1, 2028"],
    ["Hayward", "Alameda", "license", "Renew a Hayward business license", "$60"],
    [
      "Emeryville",
      "Alameda",
      "license",
      "Obtain and renew an Emeryville business license",
      "gross receipts from 2026",
    ],
    ["Brisbane", "San Mateo", "license", "Obtain a Brisbane business license or tax certificate", "$25,000"],
  ])(
    "keeps the transition visible on the right local obligation for %s",
    (city, county, category, title, fragment) => {
      const isHotel = ["Burbank", "Culver City", "Pleasanton"].includes(city);
      const profile: BusinessProfile = {
        state: "CA",
        county,
        city,
        entityType: "llc",
        activities: isHotel ? ["hotel"] : ["retail"],
      };
      const item = evaluate(profile).items.find((candidate) => candidate.title === title);
      expect(item).toMatchObject({ category, jurisdiction: "city" });
      expect(item?.description).toContain(fragment);
      expect(item?.url.length).toBeGreaterThanOrEqual(2);
      expect(localizeText(item!.description, es)).not.toBe(item!.description);
      if (isHotel) {
        expect(
          evaluate({ ...profile, activities: ["retail"] }).items.some(
            (candidate) => candidate.title === title,
          ),
        ).toBe(false);
      }
      if (city === "Emeryville") {
        expect(item?.description).not.toContain("$25 minimum");
      }
    },
  );

  it("shows Pasadena’s own booth process and does not relabel it as a dated filing", () => {
    const base: BusinessProfile = { state: "CA", county: "Los Angeles", city: "Pasadena", entityType: "llc" };
    const profile: BusinessProfile = { ...base, activities: ["food-booth"] };
    const items = evaluate(profile).items;
    const title = "Use Pasadena’s city permit for a temporary food booth";
    const row = items.find((candidate) => candidate.title === title);
    expect(row).toMatchObject({
      jurisdiction: "city",
      obligationType: "food_permit",
      frequency: "per_event",
    });
    expect(row?.url).toContain("https://www.cityofpasadena.net/public-health/environmental-health/");
    expect(
      items.some((candidate) => candidate.title.includes("Los Angeles County’s community-event food permit")),
    ).toBe(false);
    expect(evaluate(base).items.some((candidate) => candidate.title === title)).toBe(false);
    expect(buildCalendar(profile, range).events.some((e) => e.title === title)).toBe(false);
  });

  it("keeps the Yolo County tax outside incorporated cities and names the Jan 1 change", () => {
    const base: BusinessProfile = {
      state: "CA",
      county: "Yolo",
      city: "Woodland",
      entityType: "llc",
      activities: ["short-term-rental"],
    };
    const title = "File the Yolo County lodging tax return for an unincorporated location";
    const find = (p: BusinessProfile) => evaluate(p).items.find((r) => r.title === title);
    const rural = { ...base, inUnincorporatedArea: true };
    const item = find(rural);
    expect(item).toMatchObject({ jurisdiction: "county", obligationType: "lodging_tax" });
    expect(item?.description).toContain("8% to 12% on January 1, 2027");
    expect(localizeText(item!.description, es)).toContain("12 %");
    expect(find(base)).toBeUndefined();
    expect(find({ ...rural, activities: ["retail"] })).toBeUndefined();
    expect(
      buildCalendar(rural, range)
        .events.filter((e) => e.title === title)
        .map((e) => e.date),
    ).toEqual(["2027-01-31", "2027-04-30", "2027-07-31", "2027-10-31"]);
  });
});
