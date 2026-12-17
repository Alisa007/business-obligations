import { expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";

const asOf = "2026-12-17";
const cases = [
  ["Butte", "Oroville", "https://www.buttecounty.net/237/Business-Property-Statement-E-File"],
  ["Lassen", "Susanville", "https://www.lassencounty.gov/430/Forms"],
  ["Merced", "Merced", "https://www.countyofmerced.com/182/Business-Personal-Property"],
  ["San Benito", "Hollister", "https://www.sanbenitocountyca.gov/departments/assessor/business-property"],
  ["Sutter", "Yuba City", "https://ca-sutter.publicaccessnow.com/Assessor/SearchPersProp.aspx"],
  ["Trinity", "Weaverville", "https://www.trinitycounty.ca.gov/166/Business-Property-Forms"],
  ["Humboldt", "Eureka", "https://www.humboldtgov.org/2686/Forms-Applications"],
  ["Napa", "Napa", "https://www.napacounty.gov/1053/Business-Property"],
  ["Tuolumne", "Sonora", "https://www.tuolumnecounty.ca.gov/736/PersonalBusiness-Property"],
  ["Sierra", "Loyalton", "https://sierracounty.ca.gov/641/Business-and-Personal-Property-Forms"],
] as const;

it.each(cases)("routes %s County's property statement to the county filing source", (county, city, url) => {
  const profile: BusinessProfile = { state: "CA", county, city, entityType: "llc", isFormed: true };
  const title = `Check whether to file the ${county} County business personal property return`;
  const item = evaluate(profile, { asOf }).items.find((candidate) => candidate.title === title);
  expect(item?.jurisdiction).toBe("county");
  expect(item?.url?.[0]).toBe(url);
  expect(item?.nextDue).toBeUndefined();
  expect(
    buildCalendar(profile, { from: asOf, to: "2027-12-31" }).events.some((event) => event.title === title),
  ).toBe(false);
});
