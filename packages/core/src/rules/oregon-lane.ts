import { normalizeCity, normalizeCounty } from "../names";
import type { ItemDraft, Rule } from "../types";

export const oregonLaneRule: Rule = {
  id: "or.lane-local-checks",
  description: "Verified Eugene, Springfield and Lane County filing and permit checks",
  inputs: [
    "state",
    "county",
    "city",
    "inUnincorporatedArea",
    "employeeCount",
    "entityType",
    "llcTaxClassification",
    "activities",
    "naics",
  ],
  when: (p) => p.state === "OR" && normalizeCounty(p.county) === "lane",
  items: (p) => {
    const city = normalizeCity(p.city);
    const eugene = city === "eugene" && p.inUnincorporatedArea !== true;
    const selfEmployed = p.taxTreatment === "sole_prop" || p.taxTreatment === "partnership";
    const activity = (...tags: string[]) => p.activities?.some((value) => tags.includes(value)) === true;
    const shortRental = activity(
      "short-term-rental",
      "short-term-vacation-rental",
      "vacation-rental",
      "home-sharing",
    );
    const lodging =
      shortRental ||
      activity("hotel", "motel", "bed-and-breakfast", "lodging") ||
      /^7211(10|91)/.test(p.naics ?? "");
    const mobile =
      activity("food-truck", "mobile-food", "mobile-food-facility", "mobile-food-vending") ||
      (p.naics?.startsWith("72233") ?? false);
    const items: ItemDraft[] = [];
    if (eugene && p.employeeCount > 0) {
      items.push({
        key: "eugene-payroll",
        authority: "Eugene Community Safety Payroll Tax",
        title: "Eugene community safety payroll filings",
        description:
          "If you have a physical business location in Eugene, register with the city and file quarterly employer and employee payroll returns (EUG-PY-1 and EUG-PY-2), even when employee withholding is zero. The employer rate is 0.21%; eligible employers averaging at most two employees can claim 0.15% on the first $100,000. An employee working remotely in Eugene alone does not create a city business location.",
        url: ["https://www.eugene-or.gov/4864/Employer-Payroll-Tax"],
        category: "filing",
        jurisdiction: "city",
        state: p.state,
        frequency: "ongoing",
        kind: "prompt",
        verificationLevel: "page_only",
        reason: "Check city limits and activity",
      });
    }
    if (eugene && selfEmployed) {
      items.push({
        key: "eugene-self-employment",
        authority: "Eugene Community Safety Payroll Tax",
        title: "Check Eugene’s annual self-employment tax",
        description:
          "If your qualifying business has a physical location in Eugene, review Form EUG-SE even without employees. The city form excludes $400 per taxpayer; the standard rate is 0.21%, with a reduced 0.15% on the first $100,000 for eligible filers. Calendar-year filers generally file by April 15, moved to the next business day when applicable. This is separate from Lane Transit self-employment tax.",
        url: ["https://www.eugene-or.gov/4865/Self-Employment-Tax"],
        category: "filing",
        jurisdiction: "city",
        state: p.state,
        frequency: "ongoing",
        kind: "prompt",
        verificationLevel: "page_only",
        reason: "Check city limits and activity",
      });
    }
    if (lodging) {
      items.push({
        key: "lane-local-lodging",
        authority: "Oregon Department of Revenue",
        title: "Check Lane County and city lodging tax",
        description:
          "Oregon Revenue Online handles local filing with the quarterly state lodging return. Lane County charges 10% in unincorporated areas and 7% in incorporated areas; a participating city can add its own tax (Eugene and Springfield each add 4.5%). Verify the lodging address and who collects payment, especially for platform bookings. Do not add both county rates.",
        url: ["https://www.oregon.gov/dor/programs/businesses/pages/lodging.aspx"],
        category: "filing",
        jurisdiction: "county",
        state: p.state,
        frequency: "ongoing",
        kind: "prompt",
        verificationLevel: "page_only",
        reason: "Check the location and activity",
      });
    }
    if (mobile) {
      items.push({
        key: "lane-mobile-food",
        authority: "Lane County Environmental Health",
        title: "Check Lane County’s mobile food license or event approval",
        description:
          "Get county plan review when required and a mobile food unit license before operating a Lane-based unit. For a qualifying event with a unit already licensed in another county, use Lane’s separate out-of-county application at least seven business days before the event. Include the existing license and inspections; commissary records are needed only when applicable. The 2027 schedule lists $25 for that event application.",
        url: [
          "https://www.lanecountyor.gov/government/county_departments/health_and_human_services/public_health/environmental_health/restaurant__pool__hotel___campground_inspection",
        ],
        category: "permit",
        jurisdiction: "county",
        state: p.state,
        frequency: "ongoing",
        kind: "prompt",
        verificationLevel: "page_only",
        reason: "Check the location and activity",
      });
    }
    if (eugene && shortRental) {
      items.push({
        key: "eugene-str",
        authority: "City of Eugene short-term rental registration",
        title: "Register a Eugene short-term rental and renew annually",
        description:
          "Register the property with Eugene before operating a short-term rental within city limits. Registration is free and renews annually. It is separate from lodging tax collection and is not replaced by listing through a booking platform.",
        url: ["https://www.eugene-or.gov/3359/Short-Term-Rentals-in-Eugene"],
        category: "registration",
        jurisdiction: "city",
        state: p.state,
        frequency: "ongoing",
        kind: "prompt",
        verificationLevel: "page_only",
        reason: "Check city limits and activity",
      });
    }
    if (eugene && mobile) {
      items.push({
        key: "eugene-mobile-location",
        authority: "City of Eugene food truck siting",
        title: "Check where a food truck can operate in Eugene",
        description:
          "On private property, get permission from the owner and check zoning; Eugene does not issue a separate city food-truck permit for that location. Public parking stalls are not a general vending option; they may be used with a permitted special event. Check the separate downtown public-property program. County health licensing is still required.",
        url: ["https://www.eugene-or.gov/foodcarts"],
        category: "permit",
        jurisdiction: "city",
        state: p.state,
        frequency: "ongoing",
        kind: "prompt",
        verificationLevel: "page_only",
        reason: "Check city limits and activity",
      });
    }
    if (selfEmployed) {
      items.push({
        key: "lane-transit-self",
        authority: "Oregon Department of Revenue",
        title: "Check annual Lane Transit self-employment tax",
        description:
          "If net self-employment earnings from activities performed in or delivered to the Lane Transit District exceed $400, review the annual Form OR-LTD. Check actual district coverage, not just your county or mailing address. Calendar-year filers generally use the individual income tax deadline; confirm fiscal-year or partnership filing and applicable business-day adjustments.",
        url: ["https://www.oregon.gov/dor/programs/businesses/pages/self-employment.aspx"],
        category: "filing",
        jurisdiction: "county",
        state: p.state,
        frequency: "ongoing",
        kind: "prompt",
        verificationLevel: "page_only",
        reason: "Check the location and activity",
      });
    }
    return items;
  },
};
