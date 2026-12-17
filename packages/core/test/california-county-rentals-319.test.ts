import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Riverside",
    "Check Riverside County’s short-term rental certificate",
    "https://planning.rctlma.org/short-term-rental-program",
    "lottery",
  ],
  [
    "Santa Barbara",
    "Check Santa Barbara County’s inland rental permit",
    "https://www.countyofsb.org/pl-short-term-rental-ordinance",
    "before advertising",
  ],
  [
    "San Luis Obispo",
    "Get San Luis Obispo County’s vacation rental approvals",
    "https://www.slocounty.ca.gov/departments/planning-building/how-to-apply-for-a-permit-in-unincorporated-slo-co/business-license-clearance/vacation-rental-zoning-clearance",
    "Williamson Act",
  ],
  [
    "Ventura",
    "Check Ventura County’s rental overlay rules",
    "https://rma.venturacounty.gov/divisions/planning/temporary-rental-unit-ordinance-frequently-asked-questions/",
    "historic landmarks",
  ],
  [
    "Monterey",
    "Check Monterey County’s inland vacation rental license",
    "https://www.countyofmonterey.gov/government/departments-a-h/housing-community-development/planning-services/advance-planning/ordinances-plans-under-development/vacation-rentals",
    "Operation License",
  ],
  [
    "Los Angeles",
    "Check Los Angeles County’s short-term rental registration",
    "https://ttc.lacounty.gov/str/",
    "primary residence",
  ],
  [
    "Santa Cruz",
    "Choose Santa Cruz County’s hosted or non-hosted permit",
    "https://www.cdi.santacruzcountyca.gov/UPC/DiscretionaryPermitsZoning/DiscretionaryPermits/Short-TermRentals.aspx",
    "non-hosted permit",
  ],
  [
    "Napa",
    "Check Napa County’s residential rental prohibition",
    "https://www.napacounty.gov/3790/Code-Compliance-Frequently-Asked-Questio",
    "agricultural zones",
  ],
  [
    "El Dorado",
    "Choose El Dorado County’s home rental permit",
    "https://www.eldoradocounty.ca.gov/Public-Safety-Justice/Code-Enforcement-Division/VHR-Code-Enforcement-FAQ",
    "long-term tenant",
  ],
  [
    "Placer",
    "Check Eastern Placer County’s short-term rental permit",
    "https://www.placer.ca.gov/6109/Short-Term-Rental-Program",
    "Eastern Placer County",
  ],
] as const;
const mailingCities: Record<string, string> = {
  Riverside: "Riverside",
  "Santa Barbara": "Santa Barbara",
  "San Luis Obispo": "San Luis Obispo",
  Ventura: "Ventura",
  Monterey: "Monterey",
  "Los Angeles": "Los Angeles",
  "Santa Cruz": "Santa Cruz",
  Napa: "Napa",
  "El Dorado": "Placerville",
  Placer: "Auburn",
};
const asOf = "2026-12-16";
const read = (p: BusinessProfile, title: string) =>
  evaluate({ ...p, isFormed: true }, { asOf }).items.find((x) => x.title === title);
it.each(cases)(
  "includes %s County’s rental pathway only for covered county profiles",
  (county, title, url, marker) => {
    const p: BusinessProfile = {
      state: "CA",
      county,
      city: mailingCities[county]!,
      entityType: "llc",
      inUnincorporatedArea: true,
      activities: ["airbnb"],
    };
    const item = read(p, title);
    expect(item).toMatchObject({
      jurisdiction: "county",
      ruleId: "local.seeded-county",
      frequency: "per_event",
      description: expect.stringContaining(marker),
      url: expect.arrayContaining([url]),
    });
    if (!item?.description) {
      throw new Error("Missing county rental guidance");
    }
    expect(item.nextDue).toBeUndefined();
    expect(localizeText(item.title, es)).not.toBe(item.title);
    expect(localizeText(item.description, es)).not.toBe(item.description);
    expect(read({ ...p, activities: ["hotel"], naics: "721110" }, title)).toBeUndefined();
    expect(read({ ...p, inUnincorporatedArea: false }, title)).toBeUndefined();
    expect(read({ ...p, inUnincorporatedArea: undefined }, title)).toBeUndefined();
    expect(planLaunch(p, { startDate: asOf }).steps.some((x) => x.item.title === title)).toBe(true);
    expect(buildCalendar(p, { from: asOf, to: "2027-12-31" }).events.some((x) => x.title === title)).toBe(
      false,
    );
  },
);
