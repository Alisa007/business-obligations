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
const fixed = [
  [
    "San Ramon",
    "Contra Costa",
    "Obtain a San Ramon business license or tax certificate",
    "Renew a San Ramon business license",
    "filing",
  ],
  [
    "Redwood City",
    "San Mateo",
    "Obtain a Redwood City business license or tax certificate",
    "Renew a Redwood City business license tax certificate",
    "payment",
  ],
  [
    "Tustin",
    "Orange",
    "Obtain a Tustin business license or tax certificate",
    "Renew a Tustin business license for the next calendar year",
    "filing",
  ],
  [
    "Dublin",
    "Alameda",
    "Apply for an initial City of Dublin business license",
    "Renew a Dublin business registration by its expiration",
    "payment",
  ],
  [
    "Gilroy",
    "Santa Clara",
    "Obtain a Gilroy business license or tax certificate",
    "Renew a Gilroy business license on its tax-year schedule",
    "payment",
  ],
  [
    "Encinitas",
    "San Diego",
    "Obtain a Encinitas business license or tax certificate",
    "Renew an Encinitas business registration before it expires",
    "filing",
  ],
  [
    "La Mesa",
    "San Diego",
    "Obtain a La Mesa business license or tax certificate",
    "Renew a La Mesa business license at the end of its term",
    "payment",
  ],
  [
    "Cupertino",
    "Santa Clara",
    "Obtain a Cupertino business license or tax certificate",
    "Renew a Cupertino business license by its expiration",
    "filing",
  ],
  [
    "Santee",
    "San Diego",
    "Obtain a Santee business license or tax certificate",
    "Renew a Santee business license by its listed expiration",
    "filing",
  ],
  [
    "Cypress",
    "Orange",
    "Obtain a Cypress business license or tax certificate",
    "Renew a Cypress business license for the next fiscal year",
    "filing",
  ],
  [
    "Morgan Hill",
    "Santa Clara",
    "Obtain a Morgan Hill business license or tax certificate",
    "Renew a Morgan Hill business license for the July-through-June year",
    "filing",
  ],
  [
    "Danville",
    "Contra Costa",
    "Obtain a Danville business license or tax certificate",
    "Renew a Danville business license and recheck any fee exemption",
    "filing",
  ],
  [
    "Barstow",
    "San Bernardino",
    "Obtain and renew a Barstow business license",
    "Check the Barstow business license renewal date for your term",
    "payment",
  ],
  [
    "San Fernando",
    "Los Angeles",
    "Obtain and renew a San Fernando business license",
    "Renew a San Fernando business license on its assigned tax schedule",
    "payment",
  ],
  [
    "American Canyon",
    "Napa",
    "Obtain a American Canyon business license or tax certificate",
    "Renew an American Canyon business license and pay the annual fee",
    "payment",
  ],
  [
    "Angels Camp",
    "Calaveras",
    "Obtain a Angels Camp business license or tax certificate",
    "Renew an Angels Camp business license before it expires",
    "payment",
  ],
  [
    "Bradbury",
    "Los Angeles",
    "Obtain a Bradbury business license or tax certificate",
    "Pay the Bradbury annual business license tax before expiration",
    "payment",
  ],
  [
    "Capitola",
    "Santa Cruz",
    "Obtain a Capitola business license or tax certificate",
    "Pay the Capitola business license renewal tax by January 15",
    "payment",
  ],
  [
    "Chowchilla",
    "Madera",
    "Obtain a Chowchilla business license or tax certificate",
    "Pay the annual Chowchilla business license fee",
    "payment",
  ],
  [
    "Del Mar",
    "San Diego",
    "Obtain a Del Mar business license or tax certificate",
    "Renew a Del Mar business license by December 31",
    "payment",
  ],
  [
    "Exeter",
    "Tulare",
    "Obtain a Exeter business license or tax certificate",
    "Renew an Exeter business license at the start of the calendar year",
    "payment",
  ],
  [
    "Foster City",
    "San Mateo",
    "Obtain a Foster City business license or tax certificate",
    "Renew a Foster City business license and check the current tax category",
    "payment",
  ],
  [
    "Gustine",
    "Merced",
    "Obtain a Gustine business license or tax certificate",
    "Renew a Gustine business license for the next fiscal year",
    "payment",
  ],
  [
    "Hughson",
    "Stanislaus",
    "Obtain a Hughson business license or tax certificate",
    "Present the existing Hughson business license when renewing",
    "filing",
  ],
  [
    "Jackson",
    "Amador",
    "Obtain a Jackson business license or tax certificate",
    "Renew a Jackson business license on its tax schedule",
    "payment",
  ],
  [
    "McFarland",
    "Kern",
    "Obtain a McFarland business license or tax certificate",
    "Renew an existing McFarland business license through the city portal",
    "filing",
  ],
  [
    "Monte Sereno",
    "Santa Clara",
    "Obtain a Monte Sereno business license or tax certificate",
    "Pay the Monte Sereno business license renewal on July 1",
    "payment",
  ],
  [
    "Newman",
    "Stanislaus",
    "Obtain a Newman business license or tax certificate",
    "Pay the annual Newman business license renewal",
    "payment",
  ],
  [
    "Oakdale",
    "Stanislaus",
    "Obtain a Oakdale business license or tax certificate",
    "Pay the annual Oakdale business license tax",
    "payment",
  ],
  [
    "Pacific Grove",
    "Monterey",
    "Obtain a Pacific Grove business license or tax certificate",
    "File the Pacific Grove business license renewal by July 1",
    "filing",
  ],
  [
    "Rancho Palos Verdes",
    "Los Angeles",
    "Obtain a Rancho Palos Verdes business license or tax certificate",
    "Submit the Rancho Palos Verdes business license renewal application",
    "filing",
  ],
  [
    "St. Helena",
    "Napa",
    "Obtain a St. Helena business license or tax certificate",
    "Renew a St. Helena business license by January 31",
    "filing",
  ],
  [
    "Shafter",
    "Kern",
    "Obtain a Shafter business license or tax certificate",
    "Use the annual renewal option for a Shafter business license",
    "filing",
  ],
  [
    "Signal Hill",
    "Los Angeles",
    "Obtain a Signal Hill business license or tax certificate",
    "Pay the Signal Hill business license tax for your renewal period",
    "payment",
  ],
  [
    "Sonora",
    "Tuolumne",
    "Obtain a Sonora business license or tax certificate",
    "Renew a Sonora business license and pay the annual tax",
    "payment",
  ],
  [
    "Stanton",
    "Orange",
    "Obtain a Stanton business license or tax certificate",
    "Renew a Stanton business tax certificate for the next calendar year",
    "payment",
  ],
  [
    "Sutter Creek",
    "Amador",
    "Obtain a Sutter Creek business license or tax certificate",
    "Renew a Sutter Creek business license for its applicable term",
    "filing",
  ],
  [
    "Taft",
    "Kern",
    "Obtain a Taft business license or tax certificate",
    "File the sworn prior-year statement with the Taft business tax renewal",
    "filing",
  ],
  [
    "West Hollywood",
    "Los Angeles",
    "Obtain a West Hollywood business license or tax certificate",
    "Renew the West Hollywood business tax certificate each year",
    "filing",
  ],
  [
    "Woodside",
    "San Mateo",
    "Obtain a Woodside business license or tax certificate",
    "Renew a Woodside business license on its anniversary",
    "filing",
  ],
] as const;
const added = [
  [
    "El Centro",
    "Imperial",
    "Check the El Centro business license rules",
    "Pay the El Centro business license tax on your assigned renewal cycle",
    "payment",
  ],
  [
    "Porterville",
    "Tulare",
    "Review applicable local licenses and permits in Porterville",
    "Pay the Porterville business license tax on the schedule for your class",
    "payment",
  ],
  [
    "Villa Park",
    "Orange",
    "Check the Villa Park business license rules",
    "Renew the Villa Park business license and report receipts when required",
    "payment",
  ],
  [
    "Waterford",
    "Stanislaus",
    "Check the Waterford business license rules",
    "Pay the annual Waterford business license tax in advance",
    "payment",
  ],
  [
    "Riverbank",
    "Stanislaus",
    "Obtain a Riverbank business license or tax certificate",
    "Renew the Riverbank business license and pay the applicable fee",
    "payment",
  ],
  [
    "Poway",
    "San Diego",
    "Check the Poway business license rules",
    "Renew the Poway business certificate through city online services",
    "filing",
  ],
  [
    "Hollister",
    "San Benito",
    "Review applicable local licenses and permits in Hollister",
    "Renew the Hollister business license for the applicable term",
    "payment",
  ],
  [
    "Imperial",
    "Imperial",
    "Obtain an Imperial city business license",
    "Renew the Imperial business license for the period on your record",
    "payment",
  ],
] as const;
describe("California city license renewal scheduling", () => {
  it.each([...fixed, ...added])(
    "places the %s renewal after its setup license",
    (city, county, initial, renewal, category) => {
      const business = profile(city, county);
      const plan = planLaunch(business, { startDate: asOf });
      const setup = plan.steps.find((s) => s.item.title === initial);
      const upkeep = plan.steps.find((s) => s.item.title === renewal);
      expect(setup?.phase).toBe("license");
      expect(upkeep?.phase).toBe("operate");
      expect(upkeep?.dependsOn).toContain(setup!.item.id);
      expect(upkeep?.item).toMatchObject({
        category,
        jurisdiction: "city",
        kind: "prompt",
        frequency: "ongoing",
      });
      expect(upkeep?.item.due).toBeUndefined();
      expect(localizeText(renewal, es)).not.toBe(renewal);
      expect(localizeText(upkeep!.item.description, es)).not.toBe(upkeep!.item.description);
      expect(
        evaluate({ ...business, inUnincorporatedArea: true }, { asOf }).items.some(
          (i) => i.title === renewal,
        ),
      ).toBe(false);
      expect(
        buildCalendar(business, { from: "2027-01-01", to: "2027-12-31" }).events.some(
          (e) => e.title === renewal,
        ),
      ).toBe(false);
    },
  );
  it.each(["Nevada", "Placer"])("does not prescribe a general Truckee license in %s County", (county) => {
    const items = evaluate(profile("Truckee", county), { asOf }).items.filter(
      (i) => i.ruleId === "local.seeded-city",
    );
    expect(items.some((i) => i.title === "Obtain a Truckee business license")).toBe(false);
    const guidance = items.find(
      (i) => i.title === "Check whether Truckee requires a specialty business license",
    );
    expect(guidance).toMatchObject({
      kind: "prompt",
      provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
    });
    expect(guidance?.description).toContain("does not issue a general town business license");
    expect(guidance?.description).toContain("taxi services and gun sales");
    expect(localizeText(guidance!.description, es)).not.toBe(guidance!.description);
  });
});
