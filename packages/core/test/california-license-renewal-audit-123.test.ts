import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const asOf = "2026-12-12";
const cases = [
  [
    "Cupertino",
    "Santa Clara",
    "Obtain a Cupertino business license or tax certificate",
    "Renew a Cupertino business license by its expiration",
    "current license's expiration date",
  ],
  [
    "Cypress",
    "Orange",
    "Obtain a Cypress business license or tax certificate",
    "Renew a Cypress business license for the next fiscal year",
    "expire on June 30",
  ],
  [
    "American Canyon",
    "Napa",
    "Obtain a American Canyon business license or tax certificate",
    "Renew an American Canyon business license and pay the annual fee",
    "first business day of January",
  ],
  [
    "Capitola",
    "Santa Cruz",
    "Obtain a Capitola business license or tax certificate",
    "Pay the Capitola business license renewal tax by January 15",
    "pay the renewal tax by January 15",
  ],
  [
    "Exeter",
    "Tulare",
    "Obtain a Exeter business license or tax certificate",
    "Renew an Exeter business license at the start of the calendar year",
    "renews January 1",
  ],
  [
    "Jackson",
    "Amador",
    "Obtain a Jackson business license or tax certificate",
    "Renew a Jackson business license on its tax schedule",
    "payable in advance on July 1",
  ],
  [
    "Newman",
    "Stanislaus",
    "Obtain a Newman business license or tax certificate",
    "Pay the annual Newman business license renewal",
    "renewal on July 1",
  ],
  [
    "Oakdale",
    "Stanislaus",
    "Obtain a Oakdale business license or tax certificate",
    "Pay the annual Oakdale business license tax",
    "payable January 1",
  ],
  [
    "Pacific Grove",
    "Monterey",
    "Obtain a Pacific Grove business license or tax certificate",
    "File the Pacific Grove business license renewal by July 1",
    "August 1 as the deadline for taxes and fees",
  ],
  [
    "Rancho Palos Verdes",
    "Los Angeles",
    "Obtain a Rancho Palos Verdes business license or tax certificate",
    "Submit the Rancho Palos Verdes business license renewal application",
    "Paying already assessed fees alone",
  ],
] as const;
describe("California city business license renewal guidance (batch 123)", () => {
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
