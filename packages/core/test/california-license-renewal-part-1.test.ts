import { buildCalendar, evaluate, planLaunch, type BusinessProfile } from "../src";
import { describe, expect, it } from "vitest";

{
  {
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
      it.each(cases)(
        "separates first issue and renewal in %s",
        (city, county, initialTitle, title, detail) => {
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
          expect(
            evaluate({ ...business, inUnincorporatedArea: true }, { asOf }).items.some(
              (i) => i.title === title,
            ),
          ).toBe(false);
          expect(
            buildCalendar(business, { from: "2027-01-01", to: "2027-12-31" }).events.some(
              (e) => e.title === title,
            ),
          ).toBe(false);
        },
      );
    });
  } // california-license-renewal-audit-123.test.ts
  {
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
    describe("California city business license renewal guidance", () => {
      it.each(cases)(
        "separates first issue and renewal in %s",
        (city, county, initialTitle, title, detail) => {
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
          expect(
            evaluate({ ...business, inUnincorporatedArea: true }, { asOf }).items.some(
              (i) => i.title === title,
            ),
          ).toBe(false);
          expect(
            buildCalendar(business, { from: "2027-01-01", to: "2027-12-31" }).events.some(
              (e) => e.title === title,
            ),
          ).toBe(false);
        },
      );
    });
  } // california-license-renewal-audit-124.test.ts
  {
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
    describe("California city business license renewal guidance", () => {
      it.each(cases)(
        "separates first issue and renewal in %s",
        (city, county, initialTitle, title, detail) => {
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
          expect(
            evaluate({ ...business, inUnincorporatedArea: true }, { asOf }).items.some(
              (i) => i.title === title,
            ),
          ).toBe(false);
          expect(
            buildCalendar(business, { from: "2027-01-01", to: "2027-12-31" }).events.some(
              (e) => e.title === title,
            ),
          ).toBe(false);
        },
      );
    });
  } // california-license-renewal-audit-125.test.ts
  {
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
    describe("California city business license renewal guidance", () => {
      it.each(cases)(
        "separates first issue and renewal in %s",
        (city, county, initialTitle, title, detail) => {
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
          expect(
            evaluate({ ...business, inUnincorporatedArea: true }, { asOf }).items.some(
              (i) => i.title === title,
            ),
          ).toBe(false);
          expect(
            buildCalendar(business, { from: "2027-01-01", to: "2027-12-31" }).events.some(
              (e) => e.title === title,
            ),
          ).toBe(false);
        },
      );
    });
  } // california-license-renewal-audit-126.test.ts
  {
    const asOf = "2026-12-12";
    const cases = [
      [
        "Mountain View",
        "Santa Clara",
        "Apply for a new Mountain View business license",
        "Renew and pay the Mountain View business license tax",
        "before the current license expires",
      ],
      [
        "San Leandro",
        "Alameda",
        "Review applicable local licenses and permits in San Leandro",
        "Renew and pay the annual San Leandro business license tax",
        "January 31 as its usual annual business-license renewal deadline",
      ],
      [
        "Livermore",
        "Alameda",
        "Apply for an initial Livermore business license",
        "Renew the Livermore business license and pay its annual tax",
        "due in advance January 1",
      ],
      [
        "Milpitas",
        "Santa Clara",
        "Start a Milpitas business license application",
        "Pay for renewal of your Milpitas business license",
        "state-licensed contractor notices are sent 45 days before expiration",
      ],
      [
        "South San Francisco",
        "San Mateo",
        "Check the South San Francisco business license rules",
        "Renew the South San Francisco business license and pay its tax",
        "payable in advance on January 1",
      ],
      [
        "La Habra",
        "Orange",
        "Check the La Habra business license rules",
        "Renew the La Habra business license and pay the renewal charges",
        "application fee at each renewal",
      ],
      [
        "Cerritos",
        "Los Angeles",
        "Check the Cerritos business license rules",
        "Pay and renew an existing Cerritos business license in the city portal",
        "notices 45 days before expiration",
      ],
      [
        "Ceres",
        "Stanislaus",
        "Check the Ceres business license rules",
        "Renew the Ceres business license and file any assigned reports",
        "does not mean every business files quarterly",
      ],
      [
        "Campbell",
        "Santa Clara",
        "Check the Campbell business license rules",
        "Renew the Campbell business license and pay the annual tax",
        "30 days before expiration",
      ],
      [
        "Farmersville",
        "Tulare",
        "Check the Farmersville business license rules",
        "Renew and pay the Farmersville business license for the next year",
        "expire at the end of December",
      ],
    ] as const;
    describe("California city business license renewal guidance", () => {
      it.each(cases)(
        "separates first issue and renewal in %s",
        (city, county, initialTitle, title, detail) => {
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
          const plan = planLaunch(business, { startDate: asOf });
          const setup = plan.steps.find((s) => s.item.title === initialTitle);
          const upkeep = plan.steps.find((s) => s.item.title === title);
          expect(setup?.phase).toBe("license");
          expect(upkeep?.phase).toBe("operate");
          expect(upkeep?.dependsOn).toContain(setup!.item.id);
          expect(renewal?.due).toBeUndefined();
          expect(
            evaluate({ ...business, inUnincorporatedArea: true }, { asOf }).items.some(
              (i) => i.title === title,
            ),
          ).toBe(false);
          expect(
            buildCalendar(business, { from: "2027-01-01", to: "2027-12-31" }).events.some(
              (e) => e.title === title,
            ),
          ).toBe(false);
        },
      );
    });
  }
}
