import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const asOf = "2026-12-12";
const cases = [
  [
    "San Ramon",
    "Contra Costa",
    "Obtain a San Ramon business license or tax certificate",
    "Renew a San Ramon business license",
    "one year after issuance",
  ],
  [
    "Redwood City",
    "San Mateo",
    "Obtain a Redwood City business license or tax certificate",
    "Renew a Redwood City business license tax certificate",
    "June 30 as the annual expiration",
  ],
  [
    "Tustin",
    "Orange",
    "Obtain a Tustin business license or tax certificate",
    "Renew a Tustin business license for the next calendar year",
    "January 1 through December 31",
  ],
  [
    "Dublin",
    "Alameda",
    "Apply for an initial City of Dublin business license",
    "Renew a Dublin business registration by its expiration",
    "by the registration expiration date",
  ],
  [
    "Gilroy",
    "Santa Clara",
    "Obtain a Gilroy business license or tax certificate",
    "Renew a Gilroy business license on its tax-year schedule",
    "fixed-fee license year on July 1",
  ],
  [
    "Encinitas",
    "San Diego",
    "Obtain a Encinitas business license or tax certificate",
    "Renew an Encinitas business registration before it expires",
    "365 days after issuance",
  ],
  [
    "La Mesa",
    "San Diego",
    "Obtain a La Mesa business license or tax certificate",
    "Renew a La Mesa business license at the end of its term",
    "end of the 12-month term",
  ],
  [
    "Santee",
    "San Diego",
    "Obtain a Santee business license or tax certificate",
    "Renew a Santee business license by its listed expiration",
    "on or before that expiration",
  ],
  [
    "Morgan Hill",
    "Santa Clara",
    "Obtain a Morgan Hill business license or tax certificate",
    "Renew a Morgan Hill business license for the July-through-June year",
    "valid July through June",
  ],
  [
    "Foster City",
    "San Mateo",
    "Obtain a Foster City business license or tax certificate",
    "Renew a Foster City business license and check the current tax category",
    "annual business license tax due January 1",
  ],
] as const;
describe("California city business license renewal guidance", () => {
  it.each(cases)("separates first issue and renewal in %s", (city, county, initialTitle, title, detail) => {
    const business: BusinessProfile = {
      state: "CA",
      city,
      county,
      entityType: "llc",
      inUnincorporatedArea: false,
      naics: "541611",
    };
    const items = evaluate(business, { asOf }).items.filter(
      (i) => i.ruleId === "local.seeded-city" && i.obligationType === "business_license",
    );
    expect(items).toHaveLength(2);
    expect(items.some((i) => i.title === initialTitle)).toBe(true);
    const renewal = items.find((i) => i.title === title);
    expect(renewal).toMatchObject({
      jurisdiction: "city",
      frequency: "ongoing",
      kind: "prompt",
      provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
    });
    expect(renewal?.description).toContain(detail);
    expect(renewal?.due).toBeUndefined();
    expect(localizeText(renewal!.title, es)).not.toBe(renewal!.title);
    expect(localizeText(renewal!.description, es)).not.toBe(renewal!.description);
    expect(
      evaluate({ ...business, inUnincorporatedArea: true }, { asOf }).items.some((i) => i.title === title),
    ).toBe(false);
    expect(
      buildCalendar(business, { from: "2027-01-01", to: "2027-12-31" }).events.some((e) => e.title === title),
    ).toBe(false);
  });
});
