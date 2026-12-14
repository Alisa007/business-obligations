import { describe, expect, it } from "vitest";
import { findCity } from "../src";

const cases = [
  ["Chino", "https://cityofchino.org/DocumentCenter/View/1973/Business-License-Information-PDF"],
  ["Redlands", "https://www.redlands.gov/wp-content/uploads/2019/03/water_heater_requirements.pdf"],
  ["Foster City", "https://www.fostercity.org/m/faq#question-207-answer"],
  [
    "Hemet",
    "https://www.hemetca.gov/DocumentCenter/View/10359/CERTIFICATE-OF-OCCUPANCY-PACKET-UPDATED-90624-1",
  ],
  ["Hemet", "https://hemetca.gov/DocumentCenter/View/685/Home-Occupation-Permit"],
  ["Lodi", "https://www.lodi.gov/DocumentCenter/View/9957"],
  ["Rocklin", "https://www.rocklin.ca.gov/DocumentCenter/View/1549"],
  ["Rocklin", "https://www.rocklin.ca.gov/DocumentCenter/View/460"],
  ["Panorama City", "https://finance.lacity.gov/tax-education/new-business-registration/how-register-btrc"],
  ["Visalia", "https://www.visalia.gov/m/faq"],
] as const;

describe("California application source migration (batch 222)", () => {
  it.each(cases)("exposes the current application source for %s", (city, url) => {
    const record = findCity("CA", city);
    expect(record).toBeDefined();
    expect(JSON.stringify(record)).toContain(url);
  });
});
