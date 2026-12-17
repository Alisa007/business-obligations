import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, nextDueDate, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Tracy",
    "San Joaquin",
    "Obtain and renew a Tracy business tax certificate",
    "Some classifications run quarterly",
    null,
  ],
  ["Lathrop", "San Joaquin", "Obtain and renew a Lathrop business license", "expire December 31", "02-15"],
  ["Ripon", "San Joaquin", "Obtain and renew a Ripon business license", "payment is due January 1", "01-01"],
  ["Woodland", "Yolo", "Obtain and renew a Woodland business license", "equal to the amount due", null],
  ["Davis", "Yolo", "Obtain and renew a Davis business license", "only receipts generated in Davis", "01-01"],
  [
    "Escalon",
    "San Joaquin",
    "Obtain and renew an Escalon business license",
    "documents requested on the form",
    "01-01",
  ],
  [
    "Union City",
    "Alameda",
    "Obtain and renew a Union City business license",
    "gross receipts from the prior tax year",
    "anniversary",
  ],
  ["Albany", "Alameda", "Obtain and renew an Albany business license", "a license term that starts", null],
  [
    "Orinda",
    "Contra Costa",
    "Obtain and renew an Orinda business registration",
    "exempts family child care homes",
    null,
  ],
  [
    "San Pablo",
    "Contra Costa",
    "Obtain and renew a San Pablo business license",
    "renewal form and payment by the expiration",
    null,
  ],
] as const;
const asOf = "2026-12-11";
const lookup = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
describe("California city license payment deadlines and renewal applicability", () => {
  it.each(cases)(
    "keeps the license in the applicable %s jurisdiction",
    (city, county, title, detail, date) => {
      const profile: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "541511" };
      const item = lookup(profile, title);
      expect(item).toMatchObject({
        jurisdiction: "city",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
      });
      expect(item?.kind).not.toBe("prompt");
      expect(item?.description).toContain(detail);
      expect(localizeText(item!.title, es)).not.toBe(item!.title);
      expect(localizeText(item!.description, es)).not.toBe(item!.description);
      expect(lookup({ ...profile, inUnincorporatedArea: true }, title)).toBeUndefined();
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
