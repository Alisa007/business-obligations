import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, nextDueDate, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Newark",
    "Alameda",
    "Obtain and renew a Newark business tax certificate",
    "delinquency starts 30 days",
    null,
  ],
  [
    "Anderson",
    "Shasta",
    "Obtain and renew an Anderson business license",
    "complete and sign the notice",
    null,
  ],
  [
    "Placerville",
    "El Dorado",
    "Obtain and renew a Placerville business tax certificate",
    "the seller’s license does not transfer",
    "09-01",
  ],
  [
    "Live Oak",
    "Sutter",
    "Obtain and renew a Live Oak business license",
    "Collector can assign another ending period",
    null,
  ],
  [
    "Williams",
    "Colusa",
    "Obtain and renew a Williams business license",
    "one year from its original issuance or renewal",
    "anniversary",
  ],
  [
    null,
    "Colusa",
    "Obtain and renew the Colusa County business license",
    "license year ends December 31",
    null,
  ],
  [
    null,
    "El Dorado",
    "Obtain and renew the El Dorado County business license",
    "A business sale ends the old license",
    null,
  ],
  [
    null,
    "Mendocino",
    "Obtain and renew a Mendocino County business license",
    "March through February or September through August",
    null,
  ],
  [
    null,
    "San Benito",
    "Obtain and renew the San Benito County business license",
    "annual licenses expire June 30",
    "06-30",
  ],
  [
    null,
    "Solano",
    "Check whether to obtain and renew a Solano County business license",
    "owner questionnaire, declaration and fee",
    null,
  ],
] as const;
const countyCities: Record<string, string> = {
  Colusa: "Colusa",
  "El Dorado": "Placerville",
  Mendocino: "Ukiah",
  "San Benito": "Hollister",
  Solano: "Fairfield",
};
const asOf = "2026-12-11";
const lookup = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find(
    (i) =>
      i.title === title &&
      i.ruleId ===
        (profile.city && !profile.inUnincorporatedArea ? "local.seeded-city" : "local.seeded-county"),
  );
describe("California city and county license renewals", () => {
  it.each(cases)(
    "keeps the license in the applicable %s jurisdiction",
    (city, county, title, detail, date) => {
      const profile: BusinessProfile = {
        state: "CA",
        ...(city ? { city } : { city: countyCities[county], inUnincorporatedArea: true }),
        county,
        entityType: "llc",
        naics: "541511",
      };
      const item = lookup(profile, title);
      expect(item).toMatchObject({
        jurisdiction: city ? "city" : "county",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
      });
      if (!city && county === "Solano") {
        expect(item?.kind).toBe("prompt");
      } else {
        expect(item?.kind).not.toBe("prompt");
      }
      expect(item?.description).toContain(detail);
      expect(localizeText(item!.title, es)).not.toBe(item!.title);
      expect(localizeText(item!.description, es)).not.toBe(item!.description);
      const differentProfile = city
        ? { ...profile, inUnincorporatedArea: true }
        : { ...profile, inUnincorporatedArea: false };
      expect(evaluate(differentProfile, { asOf }).items.some((i) => i.title === title)).toBe(false);
      const events = buildCalendar(profile, { from: "2027-01-01", to: "2027-12-31" }).events.filter(
        (e) => e.title === title,
      );
      if (date === "anniversary") {
        const due = item?.due;
        if (!due) {
          throw new Error("missing issue-date basis");
        }
        expect(due).toMatchObject({ from: "license_issued" });
        expect(nextDueDate(due, { asOf, biennial: false, licenseIssuedOn: "2026-03-03" })).toBe("2027-03-03");
      }
      if (!date) {
        expect(item?.due).toBeUndefined();
      }
      expect(events.map((e) => e.date)).toEqual(date && date !== "anniversary" ? [`2027-${date}`] : []);
    },
  );
});
