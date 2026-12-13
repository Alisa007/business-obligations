import { hasEmployees } from "../entity";
import { findCity, normalizeCity } from "../data";
import { placeFacts } from "../jurisdiction";
import type { ItemDraft, ResolvedProfile, Rule } from "../types";

const familyChildCare = "family-child-care-home";
const familyHomeGuidance =
  "https://www.cdss.ca.gov/inforesources/child-care-licensing/resources-for-providers/family-child-care-home-providers-remedies-for-housing-discrimination";

export const isCaliforniaFamilyChildCareHome = (p: ResolvedProfile): boolean =>
  p.state === "CA" &&
  p.homeBased &&
  (p.industry === "childcare" || p.industry === "general") &&
  p.activities?.includes(familyChildCare) === true &&
  p.activities.every((activity) => activity === familyChildCare);

export function adjustCaliforniaChildCareLocalItem(
  p: ResolvedProfile,
  ruleId: string,
  item: ItemDraft,
): ItemDraft | undefined {
  if (
    p.state !== "CA" ||
    item.state !== "CA" ||
    (item.jurisdiction !== "city" && item.jurisdiction !== "county")
  ) {
    return item;
  }
  const localPremisesApproval =
    ruleId === "local.business-license" ||
    ruleId === "local.home-occupation" ||
    item.obligationType === "business_license" ||
    item.obligationType === "home_occupation" ||
    item.obligationType === "zoning";
  if (!localPremisesApproval) {
    return item;
  }
  if (isCaliforniaFamilyChildCareHome(p)) {
    return undefined;
  }
  if (!p.homeBased || p.industry !== "childcare" || p.activities?.length) {
    return item;
  }
  // A home-based child care profile does not prove that the state classifies the site
  // as a family child care home. Keep the local link, but do not claim a fee or deadline.
  const sources = [...new Set([...(item.url ?? []), familyHomeGuidance])];
  return {
    title: `Check whether you need: ${item.title}`,
    description:
      "A qualifying family child care home is exempt from local business licensing, taxes and zoning permits imposed for that use. If your operation does not qualify, confirm whether this local rule applies.",
    authority: item.authority,
    jurisdiction: item.jurisdiction,
    category: item.category,
    state: item.state,
    reason: item.reason,
    obligationType: item.obligationType,
    supersedes: item.supersedes,
    kind: "prompt",
    verificationLevel: "page_only",
    frequency: "ongoing",
    url: sources,
    provenance: { confidence: "checked", checkedOn: "2026-12-09", sources },
  };
}

export function californiaChildCareChecklist(p: ResolvedProfile): ItemDraft {
  const isFamilyHome = isCaliforniaFamilyChildCareHome(p);
  const sources = [
    "https://www.cdss.ca.gov/inforesources/child-care-licensing/how-to-become-licensed/do-i-need-a-license",
    "https://www.cdss.ca.gov/inforesources/child-care-licensing/how-to-become-licensed",
    familyHomeGuidance,
  ];
  return {
    title: isFamilyHome
      ? "Check the California Family Child Care Home license"
      : "Check the California child care license and facility type",
    description: isFamilyHome
      ? "Confirm your Family Child Care Home license with the state unless a state licensing exemption applies. A qualifying small or large family child care home is a residential use by right. The city or county cannot impose a business license, fee, tax or zoning permit just for operating that home. General safety and building requirements may still apply."
      : "The state distinguishes child care centers from Family Child Care Homes in the provider’s home. Check the right state license and any licensing exemption. A qualifying family child care home is not subject to a local business license, fee, tax or zoning permit just for that use; this exception does not apply to child care centers.",
    reason: "The business provides child care in California",
    authority: "California Department of Social Services, Community Care Licensing Division",
    jurisdiction: "state",
    state: "CA",
    category: "license",
    frequency: "once",
    kind: "prompt",
    verificationLevel: "page_only",
    url: sources,
    provenance: { confidence: "checked", checkedOn: "2026-12-09", sources },
  };
}

// Los Angeles County lists these 88 municipalities: https://lacounty.gov/newsroom/public-information/la-county-cities/
const incorporatedLACities = [
  "agoura hills",
  "alhambra",
  "arcadia",
  "artesia",
  "avalon",
  "azusa",
  "baldwin park",
  "bell",
  "bellflower",
  "bell gardens",
  "beverly hills",
  "bradbury",
  "burbank",
  "calabasas",
  "carson",
  "cerritos",
  "claremont",
  "commerce",
  "compton",
  "covina",
  "cudahy",
  "culver city",
  "diamond bar",
  "downey",
  "duarte",
  "el monte",
  "el segundo",
  "gardena",
  "glendale",
  "glendora",
  "hawaiian gardens",
  "hawthorne",
  "hermosa beach",
  "hidden hills",
  "huntington park",
  "industry",
  "inglewood",
  "irwindale",
  "la canada flintridge",
  "la habra heights",
  "lakewood",
  "la mirada",
  "lancaster",
  "la puente",
  "la verne",
  "lawndale",
  "lomita",
  "long beach",
  "los angeles",
  "lynwood",
  "malibu",
  "manhattan beach",
  "maywood",
  "monrovia",
  "montebello",
  "monterey park",
  "norwalk",
  "palmdale",
  "palos verdes estates",
  "paramount",
  "pasadena",
  "pico rivera",
  "pomona",
  "rancho palos verdes",
  "redondo beach",
  "rolling hills",
  "rolling hills estates",
  "rosemead",
  "san dimas",
  "san fernando",
  "san gabriel",
  "san marino",
  "santa clarita",
  "santa fe springs",
  "santa monica",
  "sierra madre",
  "signal hill",
  "south el monte",
  "south gate",
  "south pasadena",
  "temple city",
  "torrance",
  "vernon",
  "walnut",
  "west covina",
  "west hollywood",
  "westlake village",
  "whittier",
];

// The city's name in a postal address is not always its legal municipality. Use the
// canonical place when known, and keep coverage conditional when it is not established.
function possiblyLAUnincorporated(p: ResolvedProfile): boolean {
  if (
    p.state !== "CA" ||
    !hasEmployees(p) ||
    placeFacts({ jurisdiction: "county", state: "CA" }, p)?.fips !== "06037"
  ) {
    return false;
  }
  if (p.activities?.includes("unincorporated-la-county-worksite")) {
    return true;
  }
  const place = { ...p, city: findCity(p.state, p.city, p.county)?.city ?? p.city };
  const name = normalizeCity(place.city.normalize("NFD").replace(/\p{M}/gu, ""));
  return (
    !incorporatedLACities.includes(name) &&
    placeFacts({ jurisdiction: "city", state: "CA" }, place)?.incorporated !== true
  );
}

function countyEmployerStep(title: string, description: string, sources: string[]): ItemDraft {
  return {
    title,
    description,
    reason: "Employees may work in an unincorporated area of Los Angeles County",
    authority: "Los Angeles County Department of Consumer and Business Affairs",
    jurisdiction: "county",
    state: "CA",
    category: "recordkeeping",
    frequency: "ongoing",
    kind: "prompt",
    verificationLevel: "page_only",
    url: sources,
    provenance: { confidence: "checked", checkedOn: "2026-12-09", sources },
  };
}

export const laCountyFairChanceRule: Rule = {
  id: "local.la-county-fair-chance",
  description: "Fair chance hiring in unincorporated Los Angeles County",
  inputs: ["state", "county", "city", "employeeCount", "activities"],
  when: possiblyLAUnincorporated,
  items: () =>
    countyEmployerStep(
      "Check Los Angeles County Fair Chance hiring rules",
      "Check the work address: this county ordinance applies in unincorporated areas, not throughout the county. It generally covers businesses with at least five employees regardless of location and positions averaging at least two hours a week in unincorporated Los Angeles County. Covered employers follow the county’s notice, conditional-offer, assessment and adverse-action process in addition to California law.",
      [
        "https://dcba.lacounty.gov/fairchance/",
        "https://planning.lacounty.gov/how-do-i/find-my-zoning/",
        "https://dcba.lacounty.gov/wp-content/uploads/2024/08/Fair-Chance-Ordinance-For-Employers-8.300.pdf",
      ],
    ),
};

export const laCountyFairWorkweekRule: Rule = {
  id: "local.la-county-fair-workweek",
  description: "Retail employee schedules in unincorporated Los Angeles County",
  inputs: ["state", "county", "city", "employeeCount", "industry", "naics", "activities"],
  when: (p) =>
    possiblyLAUnincorporated(p) &&
    (p.industry === "retail" ||
      /^(44|45)/.test(p.naics ?? "") ||
      p.activities?.includes("retail-operations") === true),
  items: () =>
    countyEmployerStep(
      "Check Los Angeles County Fair Workweek scheduling rules",
      "Check whether the retail work address is in unincorporated Los Angeles County. Generally, retail employers with at least 300 employees worldwide are covered for minimum-wage-eligible retail workers who work at least two hours a week in the unincorporated county. Covered employers generally give 14 days of schedule notice and follow the county rules for schedule changes, predictability pay and rest between shifts.",
      [
        "https://dcba.lacounty.gov/fairworkweek/",
        "https://planning.lacounty.gov/how-do-i/find-my-zoning/",
        "https://dcba.lacounty.gov/wp-content/uploads/2025/06/LA-County-Fair-Workweek-Ordinance-FAQs-6.25.25.pdf",
      ],
    ),
};
