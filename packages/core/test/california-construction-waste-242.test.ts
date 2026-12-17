import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const cases = [
  [
    "Anaheim",
    "Orange",
    "county",
    "Complete Orange County’s construction waste diversion packet",
    "$25 administrative fee",
    "https://pwds.oc.gov/sites/ocpwocds/files/2025-09/Final%20C%26D%20Packet%20-%20revised%2003.2025%20%281%29.pdf",
  ],
  [
    "San Rafael",
    "Marin",
    "county",
    "File Marin County’s construction recycling plan and weight tickets",
    "County Community Development Agency",
    "https://zerowastemarin.org/construction-demolition/",
  ],
  [
    "Emeryville",
    "Alameda",
    "city",
    "Submit Emeryville’s Waste Management Plan",
    "without counting alternative daily landfill cover",
    "https://www.emeryville.org/Development/Building-Division/Building-Permits-and-Programs/Construction-Demolition-Waste",
  ],
  [
    "Hayward",
    "Alameda",
    "city",
    "File Hayward’s construction debris plan",
    "over $75,000",
    "https://hayward-ca.gov/services/city-services/construction-and-demolition-debris-disposal",
  ],
  [
    "Fresno",
    "Fresno",
    "city",
    "Use Fresno’s construction debris recycling route",
    "at least eight cubic yards",
    "https://www.fresno.gov/publicutilities/trash-disposal-recycling/multi-family-commercial-services/",
  ],
  [
    "Anaheim",
    "Orange",
    "city",
    "Submit Anaheim’s waste diversion application before permit issuance",
    "before the city issues the permit",
    "https://www.anaheim.net/5390/C-D-Waste-Diversion",
  ],
  [
    "Dublin",
    "Alameda",
    "city",
    "Follow Dublin’s construction waste diversion plan",
    "75% for new construction",
    "https://www.dublin.ca.gov/147/Construction-Demolition",
  ],
  [
    "Milpitas",
    "Santa Clara",
    "city",
    "Submit Milpitas’s Part I recycling report before permit release",
    "Part I for approval",
    "https://www.milpitas.gov/1235/Construction-Demolition-Debris",
  ],
  [
    "San Leandro",
    "Alameda",
    "city",
    "Document San Leandro construction debris diversion before permit closeout",
    "$100,000 or more",
    "https://www.sanleandro.org/240/Permits-Plan-Review",
  ],
  [
    "Mountain View",
    "Santa Clara",
    "city",
    "Submit Mountain View’s construction waste plan in Green Halo",
    "before permit approval",
    "https://www.mountainview.gov/home/showpublisheddocument/7250/638266502923370000",
  ],
] as const;

describe("California permit-specific debris diversion pathways", () => {
  it.each(cases)(
    "checks %s, %s, %s applicability and source",
    (city, county, jurisdiction, title, detail, source) => {
      const find = (profile: BusinessProfile) =>
        evaluate(profile).items.find(
          (item) => item.ruleId === "local.seeded-" + jurisdiction && item.title === title,
        );
      const base: BusinessProfile = {
        state: "CA",
        county,
        city,
        entityType: "llc",
        inUnincorporatedArea: jurisdiction === "county",
      };
      const project: BusinessProfile = { ...base, projectTypes: ["new_construction"] };
      const item = find(project);
      expect(item).toMatchObject({
        jurisdiction,
        frequency: "per_event",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= "2026-12-15") },
      });
      expect(item?.description).toContain(detail);
      expect(item?.url).toContain(source);
      expect(localizeText(item!.title, es)).not.toBe(item!.title);
      expect(localizeText(item!.description, es)).not.toBe(item!.description);
      expect(find({ ...project, inUnincorporatedArea: jurisdiction === "city" })).toBeUndefined();
      expect(find({ ...base, activities: ["construction"] })).toBeUndefined();
      expect(find({ ...base, projectTypes: ["electrical"] })).toBeUndefined();
      if (county === "Marin") {
        expect(find({ ...base, projectTypes: ["demolition"] })).toBeUndefined();
      } else {
        expect(find({ ...base, projectTypes: ["demolition"] })).toBeDefined();
      }
      expect(
        buildCalendar(project, { from: "2027-01-01", to: "2027-12-31" }).events.some(
          (event) => event.title === title,
        ),
      ).toBe(false);
    },
  );

  it("does not combine Anaheim’s application with Orange County’s permit fee", () => {
    const base: BusinessProfile = {
      state: "CA",
      city: "Anaheim",
      county: "Orange",
      entityType: "llc",
      projectTypes: ["new_construction"],
    };
    const titles = (rural: boolean) =>
      evaluate({ ...base, inUnincorporatedArea: rural }).items.map((item) => item.title);
    expect(titles(false)).toContain(cases[5][3]);
    expect(titles(false)).not.toContain(cases[0][3]);
    expect(titles(true)).toContain(cases[0][3]);
    expect(titles(true)).not.toContain(cases[5][3]);
  });
});
