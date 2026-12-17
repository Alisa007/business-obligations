import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const asOf = "2026-12-12";
const cases = [
  [
    "Danville",
    "Contra Costa",
    "Obtain a Danville business license or tax certificate",
    "Renew a Danville business license and recheck any fee exemption",
    "reevaluates exemption status at each renewal",
  ],
  [
    "Barstow",
    "San Bernardino",
    "Obtain and renew a Barstow business license",
    "Check the Barstow business license renewal date for your term",
    "one year from its original issuance or renewal",
  ],
  [
    "San Fernando",
    "Los Angeles",
    "Obtain and renew a San Fernando business license",
    "Renew a San Fernando business license on its assigned tax schedule",
    "annual tax is payable January 1",
  ],
  [
    "McFarland",
    "Kern",
    "Obtain a McFarland business license or tax certificate",
    "Renew an existing McFarland business license through the city portal",
    "Select renewal rather than a new application",
  ],
  [
    "St. Helena",
    "Napa",
    "Obtain a St. Helena business license or tax certificate",
    "Renew a St. Helena business license by January 31",
    "by January 31 of the following year",
  ],
  [
    "Signal Hill",
    "Los Angeles",
    "Obtain a Signal Hill business license or tax certificate",
    "Pay the Signal Hill business license tax for your renewal period",
    "Semiannual accounts pay in advance on January 1 and July 1",
  ],
  [
    "Sonora",
    "Tuolumne",
    "Obtain a Sonora business license or tax certificate",
    "Renew a Sonora business license and pay the annual tax",
    "annual license tax is due January 1",
  ],
  [
    "Stanton",
    "Orange",
    "Obtain a Stanton business license or tax certificate",
    "Renew a Stanton business tax certificate for the next calendar year",
    "tax is due January 1",
  ],
  [
    "Sutter Creek",
    "Amador",
    "Obtain a Sutter Creek business license or tax certificate",
    "Renew a Sutter Creek business license for its applicable term",
    "30-day, six-month and annual licenses",
  ],
  [
    "Woodside",
    "San Mateo",
    "Obtain a Woodside business license or tax certificate",
    "Renew a Woodside business license on its anniversary",
    "anniversary of first obtaining the license",
  ],
] as const;
describe("California city business license renewal guidance (batch 124)", () => {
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
