import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";
const cases = [
  ["Delano", "Kern", "Obtain a Delano business license or tax certificate", "December 31", "01-01"],
  ["Arvin", "Kern", "Check the Arvin business license rules", "January 1", "01-01"],
  ["Tehachapi", "Kern", "Obtain and renew a Tehachapi business tax certificate", "June 30", "07-01"],
  [
    "Los Banos",
    "Merced",
    "Obtain a Los Banos business license or tax certificate",
    "last day of the month",
    "prompt",
  ],
  [
    "Selma",
    "Fresno",
    "Obtain a Selma business license or tax certificate",
    "anniversary of issuance",
    "prompt",
  ],
  ["Dos Palos", "Merced", "Obtain a Dos Palos business license or tax certificate", "January 1", "01-01"],
  ["Fowler", "Fresno", "Obtain a Fowler business license", "30 days", "01-01"],
  ["Reedley", "Fresno", "Obtain a Reedley business license or tax certificate", "June 30", "07-01"],
  ["Coalinga", "Fresno", "Obtain a Coalinga business license or tax certificate", "March 1", "03-01"],
  [
    "Sanger",
    "Fresno",
    "Obtain a Sanger business license or tax certificate",
    "anniversary of issuance",
    "prompt",
  ],
] as const;
const asOf = "2026-12-11";
const find = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
describe("Central Valley annual license payments and renewal terms", () => {
  it.each(cases)("shows the applicable city schedule in %s", (city, county, title, detail, schedule) => {
    const p: BusinessProfile = { city, county, state: "CA", entityType: "llc", naics: "541511" };
    expect(find(p, title)).toMatchObject({
      jurisdiction: "city",
      provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
    });
    expect(find(p, title)?.description).toContain(detail);
    expect(find({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
    const days = buildCalendar(p, { from: "2026-12-20", to: "2027-08-31" })
      .events.filter((e) => e.title === title)
      .map((e) => e.date);
    expect(days).toEqual(schedule === "prompt" ? [] : [`2027-${schedule}`]);
  });
});
