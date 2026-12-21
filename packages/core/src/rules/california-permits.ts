import { normalizeCity, normalizeCounty } from "../data";
import type { ItemDraft, ResolvedProfile, Rule } from "../types";

const COUNTY_MEHKO = "https://publichealth.lacounty.gov/eh/faq/microenterprise-home-kitchen-operation.htm";
const cityHealthOffices: Partial<Record<string, { authority: string; url: string }>> = {
  "long beach": {
    authority: "Long Beach Bureau of Environmental Health",
    url: "https://www.longbeach.gov/health/inspections-and-reporting/inspections/environmental-health-bureau/food-safety-program/",
  },
  pasadena: {
    authority: "Pasadena Public Health Department",
    url: "https://www.cityofpasadena.net/public-health/environmental-health/",
  },
  vernon: {
    authority: "Vernon Environmental Health Department",
    url: "https://www.cityofvernonca.gov/government/health-and-environmental-control/permits-and-invoices",
  },
};

export function californiaIndependentFoodOffice(p: ResolvedProfile) {
  return p.state === "CA" && normalizeCounty(p.county) === "los angeles"
    ? cityHealthOffices[normalizeCity(p.city)]
    : undefined;
}

export function isBerkeleyCityFoodLocation(p: ResolvedProfile): boolean {
  return (
    p.state === "CA" &&
    p.inUnincorporatedArea !== true &&
    normalizeCounty(p.county) === "alameda" &&
    normalizeCity(p.city) === "berkeley"
  );
}

export function californiaHomeFood(p: ResolvedProfile) {
  if (p.state !== "CA" || !p.homeBased) {
    return undefined;
  }
  if (p.activities?.some((a) => a === "cottage-food" || a === "cottage-food")) {
    return "cottage";
  }
  if (p.activities?.some((a) => a === "mehko" || a === "home-kitchen") || p.foodService) {
    return "meals";
  }
  return undefined;
}

const mobileFood = new Set([
  "mobile-food",
  "mobile-food-facility",
  "food-truck",
  "food-cart",
  "compact-mobile-food",
  "cmfo",
]);
const fixedFood = new Set(["fixed-food-facility", "retail-food-facility", "food-market", "restaurant"]);

export function matchesCaliforniaFixedFoodProfile(p: ResolvedProfile): boolean {
  if (p.state !== "CA") {
    return false;
  }
  const tags = (p.activities ?? []).map((name) => name.toLowerCase().replace(/_/g, "-"));
  if (tags.some((name) => fixedFood.has(name))) {
    return true;
  }
  if (
    californiaHomeFood(p) ||
    tags.some((name) => mobileFood.has(name) || ["cottage-food", "mehko", "home-kitchen"].includes(name)) ||
    p.naics?.startsWith("722330")
  ) {
    return false;
  }
  return p.naics?.startsWith("445") === true || p.foodService;
}

const cityFixedFoodDetails: Partial<Record<string, { description: string; url: string[] }>> = {
  "long beach": {
    description:
      "Use the city’s Environmental Health Bureau for approval before opening a fixed food facility. Its plan check list includes owners taking over inactive or closed premises, new facilities and applicable renovations. Confirm city health and building clearances rather than using Los Angeles County’s application.",
    url: [
      "https://www.longbeach.gov/health/inspections-and-reporting/inspections/environmental-health-bureau/plan-check/",
    ],
  },
  pasadena: {
    description:
      "Pasadena’s city plan review is not required for a currently permitted business that has stayed open if the menu, operations, equipment and services do not change. That does not transfer the seller’s health permit. New facilities and applicable changes use the city’s plan review before construction and the local health permit process before opening.",
    url: ["https://www.cityofpasadena.net/public-health/environmental-health/"],
  },
  vernon: {
    description:
      "For a fixed food facility in Vernon, use the city Food Safety program’s plan check and operating permit instructions. Vernon issues a consolidated fiscal-year public health permit covering applicable program elements. Confirm the health approval with Vernon before opening rather than relying on a Los Angeles County application.",
    url: [
      "https://www.cityofvernonca.gov/government/health-and-environmental-control/food-safety-defense-and-consumer-protection",
      "https://www.cityofvernonca.gov/government/health-and-environmental-control/permits-and-invoices",
    ],
  },
};

export const californiaFoodInputs: Rule["inputs"] = [
  "state",
  "city",
  "county",
  "industry",
  "naics",
  "foodService",
  "homeBased",
  "activities",
];

export const californiaLocalFoodRule: Rule = {
  id: "industry.california-local-food-office",
  description: "Retail food permits issued by independent Los Angeles County city health departments",
  inputs: californiaFoodInputs,
  when: (p) => !!californiaIndependentFoodOffice(p) && matchesCaliforniaFixedFoodProfile(p),
  items: (p) => {
    const office = californiaIndependentFoodOffice(p)!;
    const details = cityFixedFoodDetails[normalizeCity(p.city)]!;
    return {
      title: "Obtain the local retail food health permit",
      description: details.description,
      authority: office.authority,
      url: details.url,
      provenance: { confidence: "checked", checkedOn: "2026-12-10", sources: details.url },
      obligationType: "food_permit",
      category: "permit",
      jurisdiction: "city",
      state: "CA",
      frequency: "ongoing",
      ...(!p.foodService ? { kind: "prompt" as const, verificationLevel: "page_only" as const } : {}),
      reason: "Retail food facility in a city with its own health department",
    };
  },
};

const homeKitchenGuidance: Partial<Record<string, { description: string; url: string[] }>> = {
  "county:alameda": {
    description:
      "For a home kitchen in Alameda County outside Berkeley, use the county Environmental Health application and standard operating procedures form. Submit the applicable fees and obtain the permit before serving meals.",
    url: ["https://health.alamedacountyca.gov/frequently-asked-questions-mehko/"],
  },
  "city:berkeley": {
    description:
      "Berkeley Environmental Health, not Alameda County, handles the city’s home kitchen permit under Berkeley Municipal Code 11.28.370. Check the city’s application and current fee before serving meals.",
    url: [
      "https://berkeleyca.gov/sites/default/files/city-council-meetings/2021-01-19%20Agenda%20Packet%20-%20Council%20-%20WEB.pdf#page=85",
      "https://berkeleyca.gov/sites/default/files/documents/2020-12-01%20Item%2006%20Amending%20Berkeley%20Municipal%20Code.pdf#page=10",
    ],
  },
  "county:contra costa": {
    description:
      "Contra Costa’s permanent program requires a food safety manager certificate, the health permit packet with operating procedures and self-attestation, and a home inspection before issuance. Through December 31, 2026, initial and renewal fees are $772 and $455; starting January 1, 2027, they are $847 and $565.",
    url: [
      "https://www.cchealth.org/about-contra-costa-health/divisions/environmental-health/home-kitchens",
      "https://www.cchealth.org/about-contra-costa-health/divisions/environmental-health/scheduled-fees",
    ],
  },
  "county:imperial": {
    description:
      "Imperial County Environmental Health requires the Food Facility Health Permit and home kitchen operating procedures before operation. The county lists a $370 annual health permit; this is separate from its cottage-food registration and permit.",
    url: [
      "https://www.icphd.org/environmental-health/environmental-health-forms",
      "https://www.icphd.org/environmental-health/environmental-health-fees",
    ],
  },
  "county:marin": {
    description:
      "Marin County approved a home kitchen permit pilot covering its cities and towns. Launch is expected March 1, 2027; confirm with Environmental Health before applying or selling meals. The county lists $725 to apply and $414 to renew annually, with possible fee relief for eligible applicants.",
    url: [
      "https://www.marincounty.gov/departments/board/district-4/district-4-rodoni-reports/2026-district-4-rodoni-reports",
    ],
  },
  "county:san francisco": {
    description:
      "San Francisco enacted Ordinance 282-26 to establish a home kitchen permit and annual license fees. Verify when applications open and the current steps with the city’s Department of Public Health before serving meals.",
    url: [
      "https://sfgov.legistar.com/LegislationDetail.aspx?GUID=8D7D355A-5E29-40C0-A2F2-0128F4156BAE&ID=8238553&Options=&Search=",
    ],
  },
  "county:san mateo": {
    description:
      "Apply for the permanent San Mateo County home kitchen program through MyEHS or use the county’s PDF application if needed. The county’s FO820 permit fee is $1,460 in 2026 and $1,535 starting January 1, 2027. Check for separate city requirements.",
    url: [
      "https://www.smchealth.org/node/4020/1000",
      "https://smchealth.org/division/divisions/environmental-health-services/environmental-health-services-fees/",
    ],
  },
  "county:santa cruz": {
    description:
      "Santa Cruz County requires a home evaluation and an Environmental Health permit before a home kitchen can operate. Use the county’s evaluation request and standard operating procedures, then follow its health permit application steps.",
    url: [
      "https://scceh.com/NewHome/Programs/ConsumerProtection/Food/MicroenterpriseHomeKitchenOperations%28MEHKO%29.aspx",
    ],
  },
  "county:solano": {
    description:
      "Use Solano County Environmental Health’s home kitchen application and standard operating procedures, not its cottage-food application. The county program covers same-day meals eaten on-site or delivered, not catering or sales at another site.",
    url: [
      "https://www.solanocounty.gov/government/resource-management/environmental-health/home-based-food-operation",
    ],
  },
};

export const californiaHomeFoodRule: Rule = {
  id: "industry.california-home-food",
  description: "Separate California cottage-food and home-meal permit paths",
  inputs: californiaFoodInputs,
  when: (p) => !!californiaHomeFood(p),
  items: (p) => {
    const cottage = californiaHomeFood(p) === "cottage";
    const countyRunsMeals =
      normalizeCounty(p.county) === "los angeles" && !californiaIndependentFoodOffice(p);
    const item: ItemDraft = {
      title: cottage
        ? "Check your cottage food registration or permit"
        : "Check local licensing for a microenterprise home kitchen",
      description: cottage
        ? "For eligible shelf-stable foods made in a private home, Class A is for direct sales and requires local registration. Class B also allows authorized indirect sales through permitted third parties and requires a local permit. Review CDPH's approved foods and cottage food requirements, including food preparation, packaging and sanitation, and confirm sales limits and local requirements before operating."
        : "A Microenterprise Home Kitchen Operation can serve eligible meals from a private home only in jurisdictions that have opted in. Confirm availability and obtain the local environmental health permit before operating if eligible. Rules limit meals and sales and require food safety training and inspection. This is not a cottage-food registration or an ordinary commercial restaurant permit.",
      authority: "Local environmental health agency",
      category: "permit",
      jurisdiction: "state",
      state: "CA",
      frequency: "once",
      kind: "prompt",
      verificationLevel: "page_only",
      reason: "Prepares or serves food from a California home",
      url: cottage
        ? [
            "https://www.cdph.ca.gov/Programs/CEH/DFDCS/Pages/FDBPrograms/FoodSafetyProgram/CottageFoodOperations.aspx",
            "https://www.cdph.ca.gov/Programs/CEH/DFDCS/Pages/FDBPrograms/FoodSafetyProgram/CFORequirements.aspx",
          ]
        : [
            "https://www.cdph.ca.gov/Programs/CEH/DFDCS/Pages/FDBPrograms/FoodSafetyProgram/GeneralPermitRequirementsMEHKO.aspx",
            ...(countyRunsMeals ? [COUNTY_MEHKO] : []),
          ],
    };
    if (!cottage) {
      const key = isBerkeleyCityFoodLocation(p) ? "city:berkeley" : `county:${normalizeCounty(p.county)}`;
      const local = homeKitchenGuidance[key];
      if (local) {
        return { ...item, ...local };
      }
    }
    return !cottage && normalizeCounty(p.county) === "sacramento"
      ? {
          ...item,
          description:
            "Sacramento County’s home kitchen pilot is in development. Applications are not open; check the county before preparing meals for sale.",
          url: ["https://emd.saccounty.gov/us/en/microenterprise-home-kitchen-operations--mehko-.html"],
        }
      : item;
  },
};

export const californiaCottageFoodSafetyRule: Rule = {
  id: "industry.california-cottage-food-safety",
  description: "Food handling and labeling for declared California cottage food operations",
  inputs: californiaFoodInputs,
  when: (p) => californiaHomeFood(p) === "cottage",
  items: () => [
    {
      key: "training",
      title: "Complete the cottage food operator training",
      category: "license",
      jurisdiction: "state",
      state: "CA",
      authority: "California Department of Public Health",
      description:
        "People who prepare or package cottage food complete a food processor course within three months of registration or permit, and again every three years.",
      frequency: "ongoing",
      url: [
        "https://www.cdph.ca.gov/Programs/CEH/DFDCS/Pages/FDBPrograms/FoodSafetyProgram/CFOperatorTraining.aspx",
      ],
      reason: "Business reports operating a cottage food business from home",
    },
    {
      key: "labeling",
      title: "Label cottage food products as state guidance requires",
      category: "recordkeeping",
      jurisdiction: "state",
      state: "CA",
      authority: "California Department of Public Health",
      description:
        "Include the applicable home-kitchen statement in 12-point type on the principal display panel, the product and operator names, the registration or permit number, and the issuing agency’s county. List ingredients in descending weight order where required. Use CDPH’s checklist for allergens, net quantity and other applicable federal and state label requirements.",
      frequency: "ongoing",
      url: [
        "https://www.cdph.ca.gov/Programs/CEH/DFDCS/CDPH%20Document%20Library/FDB/FoodSafetyProgram/CottageFood/CFLabelingReq.pdf",
      ],
      reason: "Business reports operating a cottage food business from home",
    },
    {
      key: "sales-limit",
      title: "Check the cottage food sales limit",
      description:
        "CDPH lists 2026 gross annual sales limits of $88,878 for Class A and $177,756 for Class B. The limits are adjusted annually. Use the amount published for your sales year, not the unadjusted amounts in the statute or the 2026 limits for a later year.",
      category: "recordkeeping",
      jurisdiction: "state",
      state: "CA",
      authority: "California Department of Public Health",
      frequency: "ongoing",
      url: [
        "https://www.cdph.ca.gov/documents/ceh/dfdcs/fdb/foodsafetyprogram/cottagefood/cfoadjustedgrossannualsaleslimit2026.pdf",
      ],
      reason: "Business reports operating a cottage food business from home",
    },
    {
      key: "staffing",
      title: "Check cottage food staffing eligibility",
      description:
        "The operator must live in the private home where the cottage foods are prepared or packaged. The operation is limited to the operator plus one full-time-equivalent cottage food employee, excluding members of the operator’s family or household.",
      category: "recordkeeping",
      jurisdiction: "state",
      state: "CA",
      authority: "California Department of Public Health",
      frequency: "ongoing",
      url: [
        "https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=HSC&sectionNum=113758",
      ],
      reason: "Business reports operating a cottage food business from home",
    },
    {
      key: "potable-water",
      title: "Use potable water for cottage food preparation and cleaning",
      description:
        "Use water that meets potable standards or the local authority’s requirements for ingredients, handwashing and washing or sanitizing equipment. California does not require an indirect sewer connection for a cottage food operation. Check what proof the local office needs for a private well.",
      category: "recordkeeping",
      jurisdiction: "state",
      state: "CA",
      authority: "California Department of Public Health",
      frequency: "ongoing",
      url: [
        "https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=HSC&sectionNum=114365.2",
      ],
      reason: "Business reports operating a cottage food business from home",
    },
    {
      key: "advertising",
      title: "Disclose cottage food registration in public advertising",
      description:
        "If you advertise to the public, including on a website or social media, include the county of approval, the registration or permit number, and the applicable statement: “Made in a Home Kitchen” or “Repackaged in a Home Kitchen.” This is separate from the package label.",
      category: "recordkeeping",
      jurisdiction: "state",
      state: "CA",
      authority: "California Department of Public Health",
      frequency: "ongoing",
      url: [
        "https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=HSC&sectionNum=114365.2",
      ],
      reason: "Business reports operating a cottage food business from home",
    },
  ],
};

export const californiaStormwaterLicenseRule: Rule = {
  id: "industry.california-industrial-stormwater-license",
  description: "Industrial stormwater checks at California local license issuance and renewal",
  inputs: ["state", "naics", "activities", "homeBased"],
  when: (p) =>
    p.state === "CA" &&
    ((!p.homeBased && /^(31|32|33)/.test(p.naics ?? "")) ||
      p.activities?.some((a) => a === "industrial-stormwater" || a === "industrial-manufacturing") === true),
  items: () => ({
    title: "Check industrial stormwater documentation for your California business license",
    description:
      "Before a city or county issues or renews a license, check whether your facility's primary SIC code and activities trigger California's Industrial General Permit rules. If applicable, provide the WDID or application number, No Exposure Certification, or Notice of Non-Applicability identifier. A NAICS code alone does not establish coverage. This is separate from construction stormwater permitting.",
    authority: "California State Water Resources Control Board",
    reason: "May operate a facility covered by the industrial stormwater program",
    category: "registration",
    jurisdiction: "state",
    state: "CA",
    frequency: "per_event",
    kind: "prompt",
    verificationLevel: "page_only",
    url: [
      "https://www.waterboards.ca.gov/water_issues/programs/stormwater/sb_205_business_license_requirements.html",
    ],
  }),
};

/** The exemption is menu/size-specific; no profile field confirms both facts. */
const isCompactMobileFood = (p: ResolvedProfile) =>
  p.activities?.some((a) => a === "compact-mobile-food" || a === "cmfo") === true;

const isCaliforniaFoodVehicle = (p: ResolvedProfile) =>
  !isCompactMobileFood(p) &&
  !p.activities?.includes("food-cart") &&
  (p.naics?.startsWith("722330") === true || p.activities?.includes("food-truck") === true);

export const californiaMobileFoodChecks: Rule = {
  id: "industry.california-mobile-food-checks",
  description: "State food safety checks for California compact carts and mobile food vehicles",
  inputs: ["state", "naics", "activities"],
  when: (p) => p.state === "CA" && (isCompactMobileFood(p) || isCaliforniaFoodVehicle(p)),
  items: (p) => {
    const compact = isCompactMobileFood(p);
    const source = compact
      ? "https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=HSC&sectionNum=114368.1"
      : "https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=HSC&sectionNum=114315";
    return {
      key: compact ? "compact-exemption" : "vehicle-restroom-access",
      title: compact
        ? "Check California’s health permit exemption for small compact food displays"
        : "Verify restroom access for California food truck stops over one hour",
      description: compact
        ? "A compact operation may qualify for a health permit exemption under state law only if its display is 25 square feet or less and it sells only shelf-stable prepackaged food or whole uncooked produce. Food safety duties still apply and inspectors may respond to complaints or other justified concerns. Confirm local sidewalk vending approval separately."
        : "For a covered food truck stopped to sell for more than one hour, verify an approved, readily available toilet and handwashing facility within 200 feet along the walking route, unless the enforcement agency approves another arrangement. This check is conditional on the planned stop, not a general one-hour operating limit.",
      category: "permit",
      obligationType: "food_permit",
      jurisdiction: "state",
      state: "CA",
      authority: "California Retail Food Code",
      kind: "prompt",
      verificationLevel: "page_only",
      frequency: "ongoing",
      url: [source],
      provenance: { confidence: "checked", checkedOn: "2026-12-21", sources: [source] },
      reason: "Business reports a mobile food operation",
    };
  },
};
