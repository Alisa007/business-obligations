import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const base = { entityType: "llc", isFormed: true } as const;
const asOf = "2026-12-23";
const cases: [Partial<BusinessProfile>, string, string][] = [
  [
    { state: "AK", city: "Juneau", county: "Juneau" },
    "File the annual unclaimed property holder report (Alaska)",
    "https://unclaimedproperty.alaska.gov/app/reporting-guidelines",
  ],
  [
    { state: "AL", city: "Montgomery", county: "Montgomery" },
    "File the annual unclaimed property holder report (Alabama)",
    "https://unclaimed.alabama.gov/app/reporting-guidelines",
  ],
  [
    { state: "AR", city: "Jonesboro", county: "Craighead" },
    "Review applicable local licenses and permits in Jonesboro",
    "https://www.jonesboroar.gov/DocumentCenter/View/9102/Privilege-License-Application-PDF",
  ],
  [
    { state: "LA", city: "Crowley", county: "Acadia" },
    "File Acadia Parish business personal property return",
    "https://www.latax.la.gov/#documents/formreports/lat",
  ],
  [
    { state: "AK", city: "Nome", county: "Nome (CA)", activities: ["food-service"] },
    "Obtain and renew a Nome Census Area food establishment permit",
    "https://dec.alaska.gov/eh/fss/food/opening/",
  ],
  [
    { state: "AK", city: "Nome", county: "Nome (CA)", activities: ["food-service"] },
    "Obtain and renew a Nome Census Area food establishment permit",
    "https://dec.alaska.gov/commish/regulations/18-aac-31",
  ],
  [
    { state: "CA", city: "Unincorporated", county: "Alameda", inUnincorporatedArea: true, naics: "236220" },
    "Check the building and construction permit (Alameda County)",
    "https://acpermit.acgov.org/permit/portal/",
  ],
  [
    { state: "CA", city: "Clovis", county: "Fresno", homeBased: true, inUnincorporatedArea: false },
    "Complete Clovis’s Home Occupation Application before business registration",
    "https://clovisca.gov/HomeOccupationApplication",
  ],
  [
    { state: "CA", city: "Hayward", county: "Alameda", inUnincorporatedArea: false },
    "Renew a Hayward business license",
    "https://hayward.hdlgov.com/Close/Close1/BusinessLicense",
  ],
  [
    { state: "CA", city: "San Rafael", county: "Marin", inUnincorporatedArea: false },
    "Check San Rafael’s renewal or new-application process",
    "https://elicense.cityofsanrafael.org/Close/Close1/BusinessLicense",
  ],
];

it.each(cases)("exposes the specific official source for %s / %s", (location, title, source) => {
  const profile = { ...base, ...location } as BusinessProfile;
  const plan = evaluate(profile, { asOf });
  const item = plan.items.find((candidate) => candidate.title === title);
  expect(item?.url, title).toContain(source);
  expect(localize(plan, es).items.find((candidate) => candidate.id === item?.id)?.url).toContain(source);
});
it("uses October 31 for Alaska and November 1 for Alabama in evaluation and the 2027 calendar", () => {
  for (const [index, [location, title]] of cases.slice(0, 2).entries()) {
    const profile = { ...base, ...location } as BusinessProfile;
    const date = index === 0 ? "2027-10-31" : "2027-11-01";
    expect(evaluate(profile, { asOf }).items.find((entry) => entry.title === title)?.nextDue).toBe(date);
    expect(
      buildCalendar(profile, { from: "2027-01-01", to: "2027-12-31" }).events.find(
        (event) => event.title === title,
      )?.date,
    ).toBe(date);
  }
});
it("describes Jonesboro's written home approval and outside-city exception in both locales", () => {
  const profile = { ...base, state: "AR", city: "Jonesboro", county: "Craighead" } as BusinessProfile;
  const plan = evaluate(profile, { asOf });
  const item = plan.items.find((candidate) => candidate.title === cases[2]![1]);
  expect(item?.description).toContain("written zoning approval");
  expect(item?.description).toContain("another city license can submit the application alone");
  expect(localize(plan, es).items.find((candidate) => candidate.id === item?.id)?.description).toContain(
    "licencia de otra ciudad",
  );
});
