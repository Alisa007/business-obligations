import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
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
describe("California city business license renewal guidance (batch 126)", () => {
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
    const plan = planLaunch(business, { startDate: asOf });
    const setup = plan.steps.find((s) => s.item.title === initialTitle);
    const upkeep = plan.steps.find((s) => s.item.title === title);
    expect(setup?.phase).toBe("license");
    expect(upkeep?.phase).toBe("operate");
    expect(upkeep?.dependsOn).toContain(setup!.item.id);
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
