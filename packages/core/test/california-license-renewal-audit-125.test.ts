import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const asOf = "2026-12-12";
const cases = [
  [
    "Angels Camp",
    "Calaveras",
    "Obtain a Angels Camp business license or tax certificate",
    "Renew an Angels Camp business license before it expires",
    "annual license due on or before January 1",
  ],
  [
    "Bradbury",
    "Los Angeles",
    "Obtain a Bradbury business license or tax certificate",
    "Pay the Bradbury annual business license tax before expiration",
    "in advance each year before the current license expires",
  ],
  [
    "Chowchilla",
    "Madera",
    "Obtain a Chowchilla business license or tax certificate",
    "Pay the annual Chowchilla business license fee",
    "most are based on yearly gross sales",
  ],
  [
    "Del Mar",
    "San Diego",
    "Obtain a Del Mar business license or tax certificate",
    "Renew a Del Mar business license by December 31",
    "Renew by December 31",
  ],
  [
    "Gustine",
    "Merced",
    "Obtain a Gustine business license or tax certificate",
    "Renew a Gustine business license for the next fiscal year",
    "expires at fiscal year-end",
  ],
  [
    "Hughson",
    "Stanislaus",
    "Obtain a Hughson business license or tax certificate",
    "Present the existing Hughson business license when renewing",
    "presenting the current license when applying for renewal",
  ],
  [
    "Monte Sereno",
    "Santa Clara",
    "Obtain a Monte Sereno business license or tax certificate",
    "Pay the Monte Sereno business license renewal on July 1",
    "annual fee payable in advance on that date",
  ],
  [
    "Shafter",
    "Kern",
    "Obtain a Shafter business license or tax certificate",
    "Use the annual renewal option for a Shafter business license",
    "Select Annual Renewal on Shafter's business license form",
  ],
  [
    "Taft",
    "Kern",
    "Obtain a Taft business license or tax certificate",
    "File the sworn prior-year statement with the Taft business tax renewal",
    "sworn statement with the preceding year's business information",
  ],
  [
    "West Hollywood",
    "Los Angeles",
    "Obtain a West Hollywood business license or tax certificate",
    "Renew the West Hollywood business tax certificate each year",
    "business tax certificate expires February 1",
  ],
] as const;
describe("California city business license renewal guidance (batch 125)", () => {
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
