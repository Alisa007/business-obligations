import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const cases = [
  [
    "occupational-lead-fee-screening",
    "Check California’s occupational lead poisoning prevention fee",
    "160 hours",
    "https://cdtfa.ca.gov/taxes-and-fees/occupational-lead-poisoning-prevention-fee/getting-started.htm",
  ],
  [
    "used-waste-tire-hauling",
    "Check California waste tire hauler registration and manifests",
    "Registered haulers must manifest any load",
    "https://calrecycle.ca.gov/tires/manifest/participants/hauler/",
  ],
  [
    "treated-wood-waste-generation",
    "Check California treated wood waste generator reporting",
    "more than 10,000 pounds",
    "https://dtsc.ca.gov/requirements-for-generators-of-treated-wood-waste-tww-fact-sheet/",
  ],
  [
    "qualifying-lumber-retail",
    "Check California’s lumber products assessment at retail",
    "less than $25,000",
    "https://cdtfa.ca.gov/industry/california-lumber-products-assessment/retailers.htm",
  ],
  [
    "prepaid-mobile-telephony-retail",
    "Register and check surcharges for California prepaid wireless sales",
    "$0.59 for 911",
    "https://cdtfa.ca.gov/industry/sellers-of-prepaid-mobile-telephony-services-and-telecommunication-service-suppliers/sellers.htm",
  ],
  [
    "industrial-stormwater-no-exposure",
    "Recertify California industrial stormwater no-exposure status",
    "by October 1",
    "https://www.waterboards.ca.gov/water_issues/programs/stormwater/smarts/industrial/docs/nec_annual_recert_guide.pdf",
  ],
  [
    "recycling-materials-brokering",
    "Check California recycling reporting for brokers and transporters",
    "at least 100 tons",
    "https://calrecycle.ca.gov/swfacilities/rdreporting/",
  ],
  [
    "qualifying-ballast-vessel-operation",
    "Check California’s marine invasive species vessel fee",
    "300 gross registered tons",
    "https://cdtfa.ca.gov/taxes-and-fees/marine-invasive-species-fee/getting-started.htm",
  ],
] as const;
const base: BusinessProfile = { state: "CA", city: "San Diego", county: "San Diego", entityType: "llc" };
const range = { from: "2027-01-01", to: "2027-12-31" };
describe("verified California role fees and local renewal presentation", () => {
  it.each(cases)("limits %s to its stated business activity and source", (activity, title, detail, url) => {
    const p: BusinessProfile = { ...base, activities: [activity] };
    const find = (profile: BusinessProfile) => evaluate(profile).items.find((i) => i.title === title);
    const item = find(p);
    expect(item?.description).toContain(detail);
    expect(item?.url).toContain(url);
    expect(localizeText(item!.description, es)).not.toBe(item!.description);
    expect(find({ ...base, activities: ["new-tire-retail"] })).toBeUndefined();
    expect(
      find({ state: "NV", city: "Las Vegas", county: "Clark", entityType: "llc", activities: [activity] }),
    ).toBeUndefined();
    expect(buildCalendar(p, range).events.some((e) => e.title === title)).toBe(false);
  });
  it("keeps Visalia's gross-receipts fee separate from the 25 percent late payment penalty", () => {
    const p = { ...base, city: "Visalia", county: "Tulare" };
    const item = evaluate(p).items.find((i) => i.title === "Renew a Visalia business tax certificate");
    expect(item?.description).toContain("$50 administrative fee");
    expect(item?.penalty).toMatchObject({ basis: "percent", rate: 25 });
    expect(item?.url).toContain("https://www.visalia.gov/290/Business-Tax");
    expect(localizeText(item!.description, es)).not.toBe(item!.description);
    expect(buildCalendar(p, range).events.filter((e) => e.title === item?.title)).toHaveLength(2);
  });
  it("uses Carlsbad Finance and the municipal code for unchanged renewal penalties", () => {
    const item = evaluate({ ...base, city: "Carlsbad" }).items.find(
      (i) => i.title === "Renew Carlsbad business license",
    );
    expect(item?.url).toEqual(
      expect.arrayContaining([
        "https://www.carlsbadca.gov/departments/finance/business-licenses/q-a",
        "https://ecode360.com/44003375",
      ]),
    );
    expect(item?.url.some((u) => u.includes("gocodebook"))).toBe(false);
    expect(item?.description).toContain("50% after 90 days");
  });
});
