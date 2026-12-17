import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, nextDueDate, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Palm Desert",
    "Riverside",
    "Obtain a Palm Desert business license or tax certificate",
    "first day of the month after expiration",
    null,
  ],
  [
    "Cathedral City",
    "Riverside",
    "Obtain a Cathedral City business license or tax certificate",
    "assigned a different year",
    null,
  ],
  [
    "Palm Springs",
    "Riverside",
    "Check the Palm Springs business license rules",
    "anniversary of the business license tax receipt",
    "anniversary",
  ],
  [
    "Indian Wells",
    "Riverside",
    "Obtain a Indian Wells business license or tax certificate",
    "first business day of January",
    null,
  ],
  ["La Quinta", "Riverside", "Obtain a La Quinta business license", "Home Occupation Permit first", null],
  [
    "Rancho Mirage",
    "Riverside",
    "Obtain a Rancho Mirage business license or tax certificate",
    "assigned expiration and payment notice",
    null,
  ],
  [
    "Desert Hot Springs",
    "Riverside",
    "Obtain and renew a Desert Hot Springs business license",
    "first day of the month",
    null,
  ],
  [
    "Loma Linda",
    "San Bernardino",
    "Obtain a Loma Linda business license",
    "payable before January 1",
    "12-31",
  ],
  [
    "Big Bear Lake",
    "San Bernardino",
    "Obtain a Big Bear Lake business license or tax certificate",
    "the following Monday",
    null,
  ],
  [
    "Brawley",
    "Imperial",
    "Obtain a Brawley business license or tax certificate",
    "completed and signed Business License Information Update Form",
    null,
  ],
] as const;
const asOf = "2026-12-11";
const lookup = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
describe("Southern California city license renewal timing and prerequisites", () => {
  it.each(cases)(
    "keeps the license in the applicable %s jurisdiction",
    (city, county, title, detail, date) => {
      const profile: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "541511" };
      const item = lookup(profile, title);
      expect(item).toMatchObject({
        jurisdiction: "city",
        provenance: {
          checkedOn: expect.toSatisfy((on: string) => on >= (city === "Indian Wells" ? "2026-12-16" : asOf)),
        },
      });
      expect(item?.kind).not.toBe("prompt");
      expect(item?.description).toContain(detail);
      if (date === "anniversary") {
        const due = item?.due;
        if (!due) {
          throw new Error("missing renewal date rule");
        }
        expect(due).toMatchObject({ from: "license_issued" });
        expect(nextDueDate(due, { asOf, biennial: false, licenseIssuedOn: "2026-03-03" })).toBe("2027-03-03");
      }
      expect(localizeText(item!.description, es)).not.toBe(item!.description);
      expect(lookup({ ...profile, inUnincorporatedArea: true }, title)).toBeUndefined();
      const events = buildCalendar(profile, { from: "2027-01-01", to: "2027-12-31" }).events.filter(
        (e) => e.title === title,
      );
      expect(events.map((e) => e.date)).toEqual(date && date !== "anniversary" ? [`2027-${date}`] : []);
    },
  );
});
