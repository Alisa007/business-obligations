import { expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";

const cases = [
  ["Calaveras", "San Andreas", "https://www.calaverascounty.gov/assessor/Property-Assessment"],
  ["Del Norte", "Gasquet", "https://www.capropeforms.org/counties/del_norte"],
  ["Glenn", "Hamilton City", "https://www.capropeforms.org/counties/glenn"],
  ["Imperial", "Heber", "https://assessor.imperialcounty.org/personal-property/"],
  ["Inyo", "Big Pine", "https://www.capropeforms.org/counties/inyo"],
  ["Kern", "Oildale", "https://www.capropeforms.org/counties/kern"],
  ["Madera", "Oakhurst", "https://www.capropeforms.org/counties/madera"],
  [
    "Solano",
    "Green Valley",
    "https://www.solanocounty.gov/government/assessorrecorder/forms-information-sheets",
  ],
  ["Stanislaus", "Salida", "https://www.stancounty.com/assessor/PersonalProperty.shtm"],
  ["Yolo", "Esparto", "https://assessor.yolocounty.gov/180/Business-Property"],
] as const;

const asOf = "2026-12-17";
it.each(cases)("links %s County 571-L first to the official county filing route", (county, city, url) => {
  const profile: BusinessProfile = {
    state: "CA",
    county,
    city,
    entityType: "llc",
    isFormed: true,
    inUnincorporatedArea: true,
  };
  const item = evaluate(profile, { asOf }).items.find(
    (candidate) =>
      candidate.jurisdiction === "county" && /business (personal )?property/i.test(candidate.title),
  );
  expect(item?.url?.[0]).toBe(url);
  expect(item?.url?.slice(1)).toEqual(expect.arrayContaining([expect.stringContaining("sectionNum=463")]));
  expect(item?.nextDue).toBeUndefined();
  expect(
    buildCalendar(profile, { from: asOf, to: "2027-12-31" }).events.some(
      (event) => event.itemId === item?.id,
    ),
  ).toBe(false);
});
