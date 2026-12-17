import { describe, expect, it } from "vitest";
import { evaluate } from "../src";

const has = (naics: string, id: string) =>
  evaluate(
    { state: "CA", county: "Fresno", city: "Fresno", naics, entityType: "llc" },
    { asOf: "2027-01-04" },
  ).items.some((item) => item.title.endsWith(id));

describe("CalGOLD permits by trade code", () => {
  it.each([
    ["Establishment Registration", "339112", "722511"],
    ["Organic Registration Program", "111219", "541611"],
    ["Application for Registration", "811210", "541213"],
    ["Application for Approval to Operate an Accredited Institution", "611519", "541213"],
    ["License to Practice Chiropractic", "621310", "621111"],
    ["Licensure by Credential", "621210", "621111"],
    ["Mobile Dental Clinic Permit", "621210", "621111"],
    ["Oral and Maxillofacial Surgery Permit", "621210", "621111"],
    ["Practice Dental Hygiene through Licensure by Credential", "621210", "621111"],
    ["Car Washing and Polishing Registration", "811192", "811121"],
  ])("shows %s to the trade it covers only", (title, covered, other) => {
    expect(has(covered, title)).toBe(true);
    expect(has(other, title)).toBe(false);
  });
});
