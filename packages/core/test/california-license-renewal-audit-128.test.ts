import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const asOf = "2026-12-12";
const profile = (city: string, county: string): BusinessProfile => ({
  state: "CA",
  city,
  county,
  entityType: "llc",
  inUnincorporatedArea: false,
  naics: "541611",
});
const renewals = [
  [
    "Hanford",
    "Kings",
    "Check the Hanford business license rules",
    "Renew the Hanford business license in the city portal",
    "My Invoices",
  ],
  [
    "Huron",
    "Fresno",
    "Obtain a Huron business license",
    "Use the Huron renewal form for your fee classification",
    "flat-fee and gross-sales",
  ],
  [
    "San Joaquin",
    "Fresno",
    "Obtain a City of San Joaquin business license",
    "Renew the City of San Joaquin license for the term on your certificate",
    "ordinary three-month terms",
  ],
  [
    "Lancaster",
    "Los Angeles",
    "Hold a Lancaster business license",
    "Renew an existing Lancaster business license before it expires",
    "12-month term",
  ],
  [
    "Kerman",
    "Fresno",
    "Obtain a Kerman business license",
    "Pay the Kerman business license fee for your next term",
    "annual license term starts January 1",
  ],
  [
    "Pleasanton",
    "Alameda",
    "Apply for a new Pleasanton business license before opening",
    "Renew the Pleasanton business license and report the required figures",
    "expire December 31",
  ],
  [
    "Yuba City",
    "Sutter",
    "Check the Yuba City business license rules",
    "Renew the Yuba City business license on its anniversary schedule",
    "day after the license expires",
  ],
] as const;
const corrections = [
  [
    "Pinole",
    "Contra Costa",
    "Obtain a Pinole business license or tax certificate",
    "payable in advance January 1",
  ],
  [
    "City Of Industry",
    "Los Angeles",
    "Obtain a City of Industry business license or use permit",
    "Contractors and subcontractors based outside the city",
  ],
] as const;
describe("California city licensing corrections (batch 128)", () => {
  it.each(renewals)(
    "places the %s renewal after first-time licensing",
    (city, county, initial, title, detail) => {
      const business = profile(city, county);
      const plan = planLaunch(business, { startDate: asOf });
      const first = plan.steps.find((s) => s.item.title === initial);
      const renewal = plan.steps.find((s) => s.item.title === title);
      expect(first?.phase).toBe("license");
      expect(renewal?.phase).toBe("operate");
      expect(renewal?.dependsOn).toContain(first!.item.id);
      expect(renewal?.item).toMatchObject({
        kind: "prompt",
        frequency: "ongoing",
        jurisdiction: "city",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
      });
      expect(renewal?.item.description).toContain(detail);
      expect(localizeText(title, es)).not.toBe(title);
      expect(localizeText(renewal!.item.description, es)).not.toBe(renewal!.item.description);
      expect(renewal?.item.due).toBeUndefined();
      expect(
        buildCalendar(business, { from: "2027-01-01", to: "2027-12-31" }).events.some(
          (i) => i.title === title,
        ),
      ).toBe(false);
      expect(
        evaluate({ ...business, inUnincorporatedArea: true }, { asOf }).items.some((i) => i.title === title),
      ).toBe(false);
    },
  );
  it.each(corrections)("corrects existing requirements in %s", (city, county, title, detail) => {
    const items = evaluate(profile(city, county), { asOf }).items.filter(
      (i) => i.ruleId === "local.seeded-city" && i.obligationType === "business_license",
    );
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      title,
      jurisdiction: "city",
      provenance: {
        checkedOn: expect.toSatisfy((on: string) => on >= (city === "Pinole" ? "2026-12-16" : asOf)),
      },
    });
    expect(items[0]!.description).toContain(detail);
    expect(localizeText(items[0]!.description, es)).not.toBe(items[0]!.description);
    if (city === "Pinole") {
      expect(items[0]!.description).not.toContain("renewal is due December 31");
      expect(items[0]!.description).toContain("January 31");
      expect(items[0]!.description).toContain("Certificate of Compliance");
      expect(items[0]!.due).toBeUndefined();
      expect(
        buildCalendar(profile(city, county), { from: "2027-01-01", to: "2027-12-31" }).events.some(
          (event) => event.title === title,
        ),
      ).toBe(false);
    }
    if (city === "City Of Industry") {
      expect(items[0]!.description).toContain("does not charge business-license or renewal fees");
      expect(items[0]!.cost).toMatchObject({ basis: "free", amount: 0 });
    }
  });
});
