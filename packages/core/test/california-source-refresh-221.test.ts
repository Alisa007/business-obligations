import { describe, expect, it } from "vitest";
import { findCity, findCounty } from "../src";

const cases = [
  ["Siskiyou", "county", "https://www.siskiyoucounty.gov/272/Property-Statement-e-File"],
  ["Siskiyou", "county", "https://www.siskiyoucounty.gov/DocumentCenter/View/1641"],
  ["Napa", "county", "https://www.napacounty.gov/1919/CUPA"],
  [
    "Santa Cruz",
    "county",
    "https://www.countyfire.santacruzcountyca.gov/FireResources/SantaCruzCountyFireMarshal.aspx",
  ],
  [
    "Calexico",
    "city",
    "https://www.calexico.ca.gov/vertical/sites/%7B342ED706-1EBB-4FDE-BD1E-9543BAD44C09%7D/uploads/Business_license_Requirements_3-11-2025.pdf",
  ],
  ["Irvine", "city", "https://cityofirvine.gov/community-development/business-licensing"],
  ["Brea", "city", "https://www.cityofbrea.gov/111/Business-License-Tax-Requirements"],
  ["Laguna Niguel", "city", "https://cityoflagunaniguel.org/1810/No-Business-License"],
  [
    "Big Bear Lake",
    "city",
    "https://bigbearlake.gov/images/DOWNLOADS/CITY_DEPARTMENTS/BUSINESS/BUSINESS_LICENSES/BUSINESS_LICENSE_FEE_SCHEDULE/2026/Business_License_Fee_Schedule_2026.pdf",
  ],
  ["Banning", "city", "https://banningca.gov/963/Business-License"],
] as const;

describe("California licensing and county source migration (batch 221)", () => {
  it.each(cases)("exposes the current source for %s", (place, type, url) => {
    const rule = type === "city" ? findCity("CA", place) : findCounty("CA", place);
    expect(rule).toBeDefined();
    expect(JSON.stringify(rule)).toContain(url);
  });
});
