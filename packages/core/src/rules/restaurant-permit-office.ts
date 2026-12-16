import { normalizeCity, normalizeCounty } from "../names";
import type { ResolvedProfile } from "../types";

interface PermitOffice {
  authority: string;
  jurisdiction: "county" | "city" | "state";
  url: string[];
}

const paCountyOffices: Readonly<Record<string, PermitOffice>> = {
  allegheny: {
    authority: "Allegheny County Health Department",
    jurisdiction: "county",
    url: [
      "https://www.alleghenycounty.us/Services/Health-Department/Food-Safety/Restaurants-Retail-Shared-Kitchen-Users-and-Manufacturers",
    ],
  },
  bucks: {
    authority: "Bucks County Department of Health",
    jurisdiction: "county",
    url: ["https://www.buckscounty.gov/473/Retail-Food-Facility-Program"],
  },
  chester: {
    authority: "Chester County Health Department",
    jurisdiction: "county",
    url: ["https://www.chesco.org/886/Eat-Drink-Establishments"],
  },
  erie: {
    authority: "Erie County Department of Health",
    jurisdiction: "county",
    url: [
      "https://eriecountypa.gov/departments/licenses/health-department-specific/restaurants-groceries-and-events/",
    ],
  },
  montgomery: {
    authority: "Montgomery County Office of Public Health",
    jurisdiction: "county",
    url: ["https://assets.montgomerycountypa.gov/files/2026-03/Plan%20Review%20Packet.pdf"],
  },
  philadelphia: {
    authority: "Philadelphia Department of Licenses and Inspections",
    jurisdiction: "city",
    url: [
      "https://www.phila.gov/services/permits-violations-licenses/get-a-license/business-licenses/food-businesses/get-a-food-preparation-and-serving-license/",
      "https://www.phila.gov/departments/department-of-public-health/for-business-owners/food/",
    ],
  },
};

const iowaDial = "Iowa Department of Inspections, Appeals, and Licensing";
const iowaDirectory =
  "https://dial.iowa.gov/licenses/food-establishments-hotels/food-inspection-jurisdictions";

export function restaurantPermitOffice(p: ResolvedProfile): PermitOffice | undefined {
  const county = p.county && normalizeCounty(p.county);
  if (!county) {
    return undefined;
  }
  if (p.state === "PA") {
    return Object.hasOwn(paCountyOffices, county) ? paCountyOffices[county] : undefined;
  }
  if (p.state !== "IA") {
    return undefined;
  }
  switch (county) {
    case "jones":
      return {
        authority: "Linn County Public Health",
        jurisdiction: "county",
        url: [
          "https://www.linncountyiowa.gov/603/Food-Safety",
          "https://www.jonescountyiowa.gov/environmental_health/food_vending/",
        ],
      };
    case "washington":
      return {
        authority: "Washington County Environmental Health",
        jurisdiction: "county",
        url: ["https://washingtoncounty.iowa.gov/207/Food-Safety-for-Licensed-Establishments", iowaDirectory],
      };
    case "dubuque": {
      // Since October 2026 the city directs applicants to the state portal, but its local checklist only
      // applies inside the city. With an unresolved municipality, offer the state's jurisdiction directory.
      const city = p.city && normalizeCity(p.city);
      const inCity = p.inUnincorporatedArea !== true && (city === "dubuque" || city === "dubuque city");
      return {
        authority: iowaDial,
        jurisdiction: "state",
        url: inCity
          ? ["https://www.cityofdubuque.org/174/Food-License-Safety-and-Inspection", iowaDirectory]
          : [
              "https://dial.iowa.gov/licenses/food-establishments-hotels/food-service-establishments",
              iowaDirectory,
            ],
      };
    }
    default:
      return undefined;
  }
}
