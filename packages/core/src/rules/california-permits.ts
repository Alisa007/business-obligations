import { normalizeCity, normalizeCounty } from "../data";
import type { ResolvedProfile, Rule } from "../types";

const LA_FOOD_COUNTY = "https://publichealth.lacounty.gov/Eh/business/restaurants-retail-food-stores.htm";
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
  vernon: { authority: "Vernon Environmental Health Department", url: LA_FOOD_COUNTY },
};

export function californiaIndependentFoodOffice(p: ResolvedProfile) {
  return p.state === "CA" && normalizeCounty(p.county) === "los angeles"
    ? cityHealthOffices[normalizeCity(p.city)]
    : undefined;
}

export function californiaHomeFood(p: ResolvedProfile) {
  if (p.state !== "CA" || !p.homeBased) {
    return undefined;
  }
  if (p.activities?.some((a) => a === "cottage_food" || a === "cottage-food")) {
    return "cottage";
  }
  if (
    p.activities?.some((a) => a === "mehko" || a === "home_kitchen") ||
    p.foodService ||
    p.industry === "restaurant"
  ) {
    return "meals";
  }
  return undefined;
}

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
  when: (p) =>
    !!californiaIndependentFoodOffice(p) &&
    !californiaHomeFood(p) &&
    (p.industry === "restaurant" || p.foodService === true || /^(445|722)/.test(p.naics ?? "")),
  items: (p) => {
    const office = californiaIndependentFoodOffice(p)!;
    return {
      title: "Obtain the local retail food health permit",
      description:
        "Use the city's own environmental health department rather than Los Angeles County. Confirm plan review for new or altered premises and the operating permit for your retail food facility.",
      authority: office.authority,
      url: [office.url],
      category: "permit",
      jurisdiction: "city",
      state: "CA",
      frequency: "ongoing",
      ...(!p.foodService && p.industry !== "restaurant"
        ? { kind: "prompt" as const, verificationLevel: "page_only" as const }
        : {}),
      reason: "Retail food facility in a city with its own health department",
    };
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
    return {
      title: cottage
        ? "Check your cottage food registration or permit"
        : "Check local licensing for a microenterprise home kitchen",
      description: cottage
        ? "For eligible shelf-stable foods made in a private home, Class A is for direct sales and requires local registration. Class B also allows authorized indirect sales through permitted third parties and requires a local permit. See the approved foods list and confirm sales limits and local requirements before operating."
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
          ]
        : [
            "https://www.cdph.ca.gov/Programs/CEH/DFDCS/Pages/FDBPrograms/FoodSafetyProgram/GeneralPermitRequirementsMEHKO.aspx",
            ...(countyRunsMeals ? [COUNTY_MEHKO] : []),
          ],
    };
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
        "Cottage food products must carry labels that comply with state and federal labeling rules.",
      frequency: "ongoing",
      url: [
        "https://www.cdph.ca.gov/Programs/CEH/DFDCS/Pages/FDBPrograms/FoodSafetyProgram/CottageFoodOperations.aspx",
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
