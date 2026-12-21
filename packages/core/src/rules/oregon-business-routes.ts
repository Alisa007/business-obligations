import { normalizeCity, normalizeCounty } from "../names";
import type { ItemDraft, Rule } from "../types";

export const oregonBusinessRoutesRule: Rule = {
  id: "or.business-routes",
  description: "Source-checked Oregon municipal and county business pathways",
  inputs: ["state", "county", "city", "inUnincorporatedArea", "activities", "naics"],
  when: (p) => p.state === "OR",
  items: (p) => {
    const city = normalizeCity(p.city);
    const county = normalizeCounty(p.county);
    const inCity = p.inUnincorporatedArea !== true;
    const salem = city === "salem" && ["marion", "polk"].includes(county) && inCity;
    const bend = city === "bend" && county === "deschutes" && inCity;
    const activity = (...tags: string[]) => p.activities?.some((value) => tags.includes(value)) === true;
    const deschutes =
      county === "deschutes" &&
      p.inUnincorporatedArea === true &&
      (activity("secondhand-dealer", "secondhand-goods", "used-merchandise", "junk-dealer", "antiques") ||
        /^(459510|453310)/.test(p.naics ?? ""));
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
    const items: ItemDraft[] = [];
    if (deschutes) {
      items.push({
        key: "deschutes-secondhand",
        authority: "Deschutes County Clerk",
        title: "Check Deschutes County’s secondhand business license",
        description:
          "Most unincorporated businesses do not need a county business license. A business buying, selling, trading or exchanging antiques, secondhand goods or junk generally needs one under DCC 5.08. The county lists $50 for application and $25 for renewal; check the limited yard-sale and organized-event exceptions. Cities use their own rules.",
        url: ["https://www.deschutescounty.gov/541/Business-Licenses"],
        category: "license",
        jurisdiction: "county",
        state: p.state,
        frequency: "ongoing",
        kind: "prompt",
        verificationLevel: "page_only",
        reason: "Check location and business activity",
      });
    }
    if (bend && shortRental) {
      items.push({
        key: "bend-str",
        authority: "City of Bend Community Development",
        title: "Check Bend short-term rental permits and operating license",
        description:
          "Check the parcel and rental type with Bend before advertising or operating. Land-use approval and a separate operating license generally apply. Owner-occupied rentals of up to two bedrooms and qualifying infrequent rentals have distinct Type I routes; covered whole-house Type II rentals face a 500-foot separation rule. Confirm renewals and transferability rather than relying on the seller’s license.",
        url: ["https://bendoregon.gov/services/business/short-term-rentals/"],
        category: "license",
        jurisdiction: "city",
        state: p.state,
        frequency: "ongoing",
        kind: "prompt",
        verificationLevel: "page_only",
        reason: "Check location and business activity",
      });
    }
    if (salem && shortRental) {
      items.push({
        key: "salem-str",
        authority: "City of Salem Permit Application Center",
        title: "Check Salem’s short-term rental license and zoning",
        description:
          "Salem requires a license for both short-term and accessory short-term rentals. Check whether your zoning district and hosted status allow the activity; an unhosted whole-home rental exceeding 95 days per calendar year in RA, RS or NH zones needs conditional-use approval in addition to the license. Tax registration and remittance are separate.",
        url: ["https://www.cityofsalem.net/business/business-resources/licenses/short-term-rental-license"],
        category: "license",
        jurisdiction: "city",
        state: p.state,
        frequency: "ongoing",
        kind: "prompt",
        verificationLevel: "page_only",
        reason: "Check location and business activity",
      });
    }
    if (salem && lodging) {
      items.push({
        key: "salem-lodging",
        authority: "City of Salem Finance Office",
        title: "Check Salem’s monthly lodging tax and tourism fee",
        description:
          "Register with Salem and check the monthly lodging return for taxable stays under 30 days. The city lists a 9% occupancy tax and a separate 2% tourism promotion fee, which now includes short-term rentals. Report and pay the city by the last day of the following month; check amounts remitted by booking platforms. This is separate from Oregon’s quarterly state return.",
        url: [
          "https://www.cityofsalem.net/i-want-to/pay/pay-transient-occupancy-tax-and-tourism-promotion-area-fee",
        ],
        category: "filing",
        jurisdiction: "city",
        state: p.state,
        frequency: "ongoing",
        kind: "prompt",
        verificationLevel: "page_only",
        reason: "Check location and business activity",
      });
    }
    return items;
  },
};
