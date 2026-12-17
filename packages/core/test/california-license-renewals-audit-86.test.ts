import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Calistoga",
    "Napa",
    "Obtain and renew a Calistoga business license",
    "renewal tax is due January 1",
    "01-01",
  ],
  [
    "Crescent City",
    "Del Norte",
    "Obtain and renew a Crescent City business license",
    "special event vendor licenses expire May 31",
    null,
  ],
  [
    "Oroville",
    "Butte",
    "Obtain and renew an Oroville business license",
    "Semiannual licenses are due January 1 and July 1",
    null,
  ],
  ["Chico", "Butte", "Obtain and renew a Chico business license", "one- or two-year terms", null],
  [
    "Paradise",
    "Butte",
    "Check whether to obtain and renew a Paradise business license",
    "Delivery-only businesses based outside the town are exempt",
    null,
  ],
  [
    "Avenal",
    "Kings",
    "Obtain and renew an Avenal business license",
    "must report gross receipts on renewal",
    null,
  ],
  [
    "Pacifica",
    "San Mateo",
    "Obtain and renew a Pacifica business license",
    "next annual tax is payable November 1",
    "11-01",
  ],
  [
    "Auburn",
    "Placer",
    "Obtain and renew an Auburn business license",
    "payments received by July 31",
    "06-30",
  ],
  [
    "Lemoore",
    "Kings",
    "Obtain and renew a Lemoore business license",
    "annual license tax is payable January 1",
    "01-01",
  ],
  [
    "Grass Valley",
    "Nevada",
    "Obtain and renew a Grass Valley business license",
    "January 31 as the renewal filing deadline",
    null,
  ],
] as const;
const asOf = "2026-12-11";
const lookup = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
describe("California municipal tax, license and renewal boundaries", () => {
  it.each(cases)(
    "keeps the license in the applicable %s jurisdiction",
    (city, county, title, detail, date) => {
      const profile: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "541511" };
      const item = lookup(profile, title);
      expect(item).toMatchObject({
        jurisdiction: "city",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
      });
      if (city === "Paradise") {
        expect(item?.kind).toBe("prompt");
      } else {
        expect(item?.kind).not.toBe("prompt");
      }
      expect(item?.description).toContain(detail);
      expect(localizeText(item!.title, es)).not.toBe(item!.title);
      expect(localizeText(item!.description, es)).not.toBe(item!.description);
      expect(lookup({ ...profile, inUnincorporatedArea: true }, title)).toBeUndefined();
      const events = buildCalendar(profile, { from: "2027-01-01", to: "2027-12-31" }).events.filter(
        (e) => e.title === title,
      );
      if (!date) {
        expect(item?.due).toBeUndefined();
      }
      expect(events.map((e) => e.date)).toEqual(date ? [`2027-${date}`] : []);
    },
  );
});
