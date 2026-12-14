import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, findCity, findCounty, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const cases = [
  [
    "Irvine",
    "city",
    "https://cityofirvine.gov/formdirectory/community-development/home-occupation-application",
  ],
  ["Irvine", "city", "https://prism.cityofirvine.gov/s/"],
  ["Visalia", "city", "https://www.visalia.gov/DocumentCenter/View/233/Business-Tax-Application-PDF"],
  [
    "Twentynine Palms",
    "city",
    "https://www.ci.twentynine-palms.ca.us/index.asp?SEC=EB1D27E0-F23C-40D0-9CEA-4C59CE57EF38&DE=46F64F7E-DCA5-4D47-B0E8-84B6581604F2",
  ],
  [
    "Twentynine Palms",
    "city",
    "https://www.ci.twentynine-palms.ca.us/?sec=83CA828F-C6CA-4770-AFEA-7D1BAB0B203B",
  ],
  [
    "Hillsborough",
    "city",
    "https://www.hillsborough.net/DocumentCenter/View/164/Provisions-for-Home-Businesses",
  ],
  ["Hemet", "city", "https://hemetca.gov/DocumentCenter/View/6314/Sidewalk-Vending-Application-030920"],
  ["Escondido", "city", "https://www.escondido.gov/391/Transient-Occupancy-Tax"],
  ["Kern", "county", "https://kernsheriff.org/documents/licensing/application-for-business-license.pdf"],
  [
    "Los Angeles",
    "county",
    "https://admin.publichealth.lacounty.gov/eh/docs/faq/community-events-faq-en.pdf",
  ],
] as const;

describe("California official application sources (batch 223)", () => {
  it.each(cases)("keeps a current path for %s", (name, type, url) => {
    const place = type === "city" ? findCity("CA", name) : findCounty("CA", name);
    expect(JSON.stringify(place)).toContain(url);
  });

  it("distinguishes organizer submissions and the late fee without inventing a calendar date", () => {
    const profile: BusinessProfile = {
      state: "CA",
      city: "Los Angeles",
      county: "Los Angeles",
      entityType: "llc",
      activities: ["food-booth"],
    };
    const row = evaluate(profile).items.find((i) =>
      i.title.includes("community-event food permit or exemption"),
    );
    expect(row?.description).toContain("at least 30 days");
    expect(row?.description).toContain("less than 14 calendar days");
    expect(localizeText(row!.description, es)).toContain("al menos 30 días");
    expect(
      buildCalendar(profile, { from: "2026-12-14", to: "2027-12-14" }).events.some(
        (e) => e.itemId === row?.id,
      ),
    ).toBe(false);
  });
});
