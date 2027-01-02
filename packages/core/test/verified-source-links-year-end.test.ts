import { expect, it } from "vitest";
import { evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const cases: [Partial<BusinessProfile>, string, string][] = [
  [
    { state: "CA", city: "Menlo Park", county: "San Mateo", naics: "236220" },
    "Check the Menlo Park building permit rules",
    "https://www.menlopark.gov/Government/Departments/Community-Development/Building",
  ],
  [
    { state: "AK", city: "Hooper Bay", county: "Kusilvak", activities: ["food-service"] },
    "Obtain and renew an Alaska food establishment permit in Kusilvak Census Area",
    "https://dec.alaska.gov/eh/fss/food/",
  ],
  [
    { state: "OK", city: "Unincorporated", county: "Adair", inUnincorporatedArea: true },
    "File Adair County business personal property return",
    "https://oklahoma.gov/content/dam/ok/en/tax/documents/forms/ad-valorem/current/901.pdf",
  ],
  [
    { state: "OK", city: "Tulsa", county: "Tulsa" },
    "File the annual unclaimed property holder report (Oklahoma)",
    "https://oklahoma.gov/treasurer/unclaimed-property/holder-information.html",
  ],
  [
    { state: "OH", city: "Columbus", county: "Franklin" },
    "File the annual unclaimed property holder report (Ohio)",
    "https://codes.ohio.gov/ohio-revised-code/section-169.03",
  ],
  [
    { state: "NM", city: "Albuquerque", county: "Bernalillo" },
    "File the annual unclaimed property holder report (New Mexico)",
    "https://www.tax.newmexico.gov/individuals/holders-overview/",
  ],
  [
    { state: "FL", city: "Miami", county: "Miami-Dade" },
    "File the annual unclaimed property holder report (Florida)",
    "https://claimyourcashfl.gov/about/frequently-asked-questions/",
  ],
  [
    { state: "NJ", county: "Essex", city: "Newark", employeeCount: 2 },
    "File Newark employer payroll tax returns",
    "https://www.newarknj.gov/DocumentCenter/View/2741/Payroll-Tax-Booklet-2026-PDF?bidId=",
  ],
  [
    { state: "AZ", city: "Tucson", county: "Pima" },
    "File Pima County business personal property return",
    "https://azdor.gov/sites/default/files/2023-03/PROPERTY_BusinessPersonalProperty.pdf",
  ],
  [
    { state: "AZ", city: "Prescott", county: "Yavapai" },
    "File Yavapai County business personal property return",
    "https://azdor.gov/sites/default/files/2023-03/PROPERTY_BusinessPersonalProperty.pdf",
  ],
  [
    { state: "VA", city: "Richmond", county: "Richmond City" },
    "File the annual unclaimed property holder report (Virginia)",
    "https://www.vamoneysearch.gov/app/submit-a-report",
  ],
];

it.each(cases)("uses the current original source %s / %s", (location, title, source) => {
  const profile = { entityType: "llc", isFormed: true, ...location } as BusinessProfile;
  const plan = evaluate(profile, { asOf: "2026-12-31" });
  const item = plan.items.find((candidate) => candidate.title === title);
  expect(item?.url, title).toContain(source);
  expect(localize(plan, es).items.find((candidate) => candidate.id === item?.id)?.url).toContain(source);
});
