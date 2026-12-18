import { expect, it } from "vitest";
import { evaluate, type BusinessProfile } from "../src";

const cases = [
  [
    "TX",
    "Dallas",
    "Dallas",
    "city",
    "Dallas food establishment permit",
    "food",
    "https://dallascityhall.com/departments/codecompliance/consumer-health/Pages/restaurant_faqs.aspx",
  ],
  [
    "NE",
    "Hall",
    "Grand Island",
    "city",
    "local licenses and permits in Grand Island",
    "default",
    "https://www.grand-island.com/page/city-clerk",
  ],
  [
    "NY",
    "Orange",
    "Port Jervis",
    "city",
    "Port Jervis building permit",
    "default",
    "https://www.portjervisny.gov/191/Building-Department",
  ],
  [
    "MS",
    "Adams",
    "Natchez",
    "county",
    "business personal property",
    "default",
    "https://www.dor.ms.gov/node/5813",
  ],
  [
    "OH",
    "Knox",
    "Mount Vernon",
    "county",
    "Knox County food license",
    "food",
    "https://cms2.revize.com/revize/knoxpublichealth/Documents/Public%20Health/Environmental%20Health/Food%20Safety/25_PlanReviewSubmittalPacket_Knox_County_-_Copy.pdf",
  ],
  [
    "MI",
    "St. Clair",
    "Port Huron",
    "county",
    "St. Clair County food",
    "food",
    "https://stclaircounty.org/PageBuilder/scchd/Uploads/Health/Root/005%20%28Combined%29%20Temp%20Food%20Service%20License%20Application%20-%20Copy%201.pdf",
  ],
  [
    "MI",
    "Eaton",
    "Charlotte",
    "county",
    "Eaton County food service license",
    "food",
    "https://barryeatonhealth.org/restaurants-and-other-food-establishments/",
  ],
  [
    "OH",
    "Putnam",
    "Ottawa",
    "county",
    "Putnam County food license",
    "food",
    "https://putnamhealth.com/wp-content/uploads/2025/09/FILLABLE-Temporary-Food-License-Packet-Final.pdf",
  ],
  [
    "OH",
    "Tuscarawas",
    "New Philadelphia",
    "county",
    "Tuscarawas County food license",
    "food",
    "https://www.tchdnow.org/permits-and-licenses/food-safety-for-business/",
  ],
  [
    "FL",
    "Miami-Dade",
    "Miami",
    "county",
    "Miami-Dade County tourist development tax",
    "lodging",
    "https://www.miamidade.gov/global/service.page?Mduid_service=ser1499797928395868",
  ],
] as const;

it.each(cases)(
  "resolves the official %s filing source for %s / %s",
  (state, county, city, jurisdiction, title, kind, url) => {
    const p: BusinessProfile = {
      state,
      county,
      city,
      entityType: "llc",
      isFormed: true,
      inUnincorporatedArea: false,
      ...(kind === "food"
        ? { activities: ["food-service" as const], ...(state === "TX" ? { naics: "722511" } : {}) }
        : {}),
      ...(kind === "lodging" ? { activities: ["lodging" as const] } : {}),
    };
    const items = evaluate(p, { asOf: "2026-12-17" }).items.filter(
      (item) => item.jurisdiction === jurisdiction && item.title.toLowerCase().includes(title.toLowerCase()),
    );
    expect(items).not.toHaveLength(0);
    for (const item of items) {
      expect(item.url).toContain(url);
    }
  },
);
