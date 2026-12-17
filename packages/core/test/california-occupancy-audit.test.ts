import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import { describe, expect, it } from "vitest";

// california-occupancy-audit-152.test.ts
{
  const asOf = "2026-12-12";
  const rows = [
    [
      "Brea",
      "Orange",
      "Get Brea’s certificate of occupancy for your business",
      "each individual tenant",
      "certificate_of_occupancy",
    ],
    [
      "Roseville",
      "Placer",
      "Check Roseville’s certificate of occupancy before opening or changing a business",
      "changes its name",
      "certificate_of_occupancy",
    ],
    [
      "Vacaville",
      "Solano",
      "Check Vacaville’s commercial certificate of occupancy before opening",
      "occupant load and construction type",
      "certificate_of_occupancy",
    ],
    [
      "Daly City",
      "San Mateo",
      "Distinguish Daly City’s occupancy certificate from a new business inspection",
      "a remodel that changes occupancy",
      "certificate_of_occupancy",
    ],
    [
      "Palmdale",
      "Los Angeles",
      "Submit Palmdale’s commercial zoning and occupancy review",
      "in addition to the business license application",
      "zoning",
    ],
    [
      "Redlands",
      "San Bernardino",
      "Submit Redlands’ zoning clearance for your proposed business site",
      "A signed lease is not required",
      "zoning",
    ],
    [
      "San Mateo",
      "San Mateo",
      "Check San Mateo’s written planning approval before occupancy",
      "written approval from the Zoning Administrator",
      "certificate_of_occupancy",
    ],
    [
      "San Leandro",
      "Alameda",
      "Get San Leandro zoning approval before license or permit issuance",
      "then seek zoning conformance",
      "zoning",
    ],
    [
      "Clovis",
      "Fresno",
      "Apply for Clovis occupancy approval with the building permit",
      "at the same time as the building permit",
      "certificate_of_occupancy",
    ],
    [
      "Sacramento",
      "Sacramento",
      "Get Sacramento’s commercial occupancy certificate after final inspections",
      "applicable permits pass final inspections and fees are paid",
      "certificate_of_occupancy",
      "2026-12-15",
    ],
  ] as const;
  const item = (p: BusinessProfile, title: string) =>
    evaluate(p, { asOf }).items.find((i) => i.title === title);
  describe("Commercial occupancy and zoning approvals (batch 152)", () => {
    it.each(rows)(
      "uses the correct approval and trigger for %s",
      (city, county, title, detail, _obligationType, checkedOn: string = asOf) => {
        const p: BusinessProfile = {
          state: "CA",
          city,
          county,
          entityType: "llc",
          naics: "445110",
          homeBased: false,
        };
        const i = item(p, title);
        expect(i).toMatchObject({
          jurisdiction: "city",
          category: "permit",
          kind: "prompt",
          provenance: { checkedOn: expect.toSatisfy((on: string) => on >= checkedOn) },
        });
        expect(i?.description).toContain(detail);
        expect(i?.due).toBeUndefined();
        expect(localizeText(title, es)).not.toBe(title);
        expect(localizeText(i?.description ?? "", es)).not.toBe(i?.description);
        expect(item({ ...p, homeBased: undefined }, title)).toBeDefined();
        expect(item({ ...p, homeBased: true }, title)).toBeUndefined();
        expect(item({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
        expect(item({ ...p, city: "Redding", county: "Shasta" }, title)).toBeUndefined();
        expect(
          buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events.some((e) => e.title === title),
        ).toBe(false);
      },
    );
    it("keeps Sacramento’s tax certificate distinct from the building approval", () => {
      const p: BusinessProfile = {
        state: "CA",
        city: "Sacramento",
        county: "Sacramento",
        entityType: "llc",
        homeBased: false,
        naics: "445110",
      };
      const plan = evaluate(p, { asOf });
      expect(plan.items.some((i) => i.title === "Pay Sacramento business operations tax")).toBe(true);
      expect(
        item(p, "Get Sacramento’s commercial occupancy certificate after final inspections"),
      ).toBeDefined();
    });
  });
}

// california-occupancy-audit-175.test.ts
{
  const date = "2026-12-13";
  type Row = readonly [city: string, home: boolean | null, kind: string, title: string, source: string];
  const rows: readonly Row[] = [
    [
      "Adelanto",
      false,
      "zoning",
      "Check Adelanto Planning’s commercial-site zoning clearance",
      "Zoning%20Clearance%20Review_2024.pdf",
    ],
    [
      "Banning",
      true,
      "home_occupation",
      "Get the Banning home occupation permit through SmartGov",
      "https://banningca.gov/964/Steps-to-Starting-Your-Business",
    ],
    [
      "Beaumont",
      false,
      "zoning",
      "Start Beaumont commercial licensing with zoning verification",
      "https://beaumontca.gov/71/Business-Licenses",
    ],
    [
      "Calimesa",
      null,
      "business_license",
      "Apply for a Calimesa business license before opening",
      "https://calimesa.gov/168/Business-Licenses",
    ],
    [
      "Calimesa",
      true,
      "home_occupation",
      "Obtain Calimesa home occupation approval before the business license",
      "https://ecode360.com/50359550",
    ],
    [
      "Calimesa",
      false,
      "certificate_of_occupancy",
      "Check Calimesa’s commercial certificate of occupancy packet",
      "Certificate-of-Occupancy-Business-License-Packet-PDF",
    ],
    [
      "Hemet",
      false,
      "certificate_of_occupancy",
      "Check Hemet’s certificate of occupancy for commercial premises",
      "https://www.hemetca.gov/DocumentCenter/View/10359/CERTIFICATE-OF-OCCUPANCY-PACKET-UPDATED-90624-1",
    ],
    [
      "Hemet",
      true,
      "home_occupation",
      "Get Hemet’s home occupation approval for a city residence",
      "https://hemetca.gov/DocumentCenter/View/685/Home-Occupation-Permit",
    ],
    [
      "San Jacinto",
      true,
      "home_occupation",
      "Check San Jacinto’s Planning review for a home business license",
      "https://ecode360.com/48631240",
    ],
    [
      "San Jacinto",
      false,
      "certificate_of_occupancy",
      "Check San Jacinto’s occupancy approval before moving into a business space",
      "BLNonProfitPk.pdf",
    ],
  ];
  const matches = (profile: BusinessProfile, title: string) =>
    evaluate(profile, { asOf: date }).items.find((item) => item.title === title);
  const location = (city: string): BusinessProfile => ({
    state: "CA",
    city,
    county: city === "Adelanto" ? "San Bernardino" : "Riverside",
    entityType: "llc",
    naics: "541511",
  });
  describe("California business premises and startup permits (batch 175)", () => {
    it.each(rows)(
      "matches location, premises, government evidence and Spanish in %s",
      (city, home, kind, title, source) => {
        const p = { ...location(city), ...(home === null ? {} : { homeBased: home }) };
        const item = matches(p, title);
        expect(item).toMatchObject({
          jurisdiction: "city",
          obligationType: kind,
          kind: "prompt",
          provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
        });
        expect(JSON.stringify(item)).toContain(source);
        expect(localizeText(title, es)).not.toBe(title);
        expect(localizeText(item?.description ?? "", es)).not.toBe(item?.description);
        expect(matches({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
        expect(matches({ ...p, city: "Palo Alto", county: "Santa Clara" }, title)).toBeUndefined();
        if (home !== null) {
          expect(matches({ ...p, homeBased: !home }, title)).toBeUndefined();
        }
        expect(buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((x) => x.title === title)).toBe(
          false,
        );
      },
    );

    it("keeps Calimesa’s initial business license separate from a renewal and permit timing", () => {
      const p = { ...location("Calimesa"), homeBased: true };
      const steps = planLaunch(p, { startDate: date }).steps;
      const initial = steps.find(
        (x) => x.item.title === "Apply for a Calimesa business license before opening",
      );
      const renewal = steps.find((x) => x.item.title === "Use Calimesa’s OpenGov renewal process");
      expect(initial?.phase).toBe("license");
      expect(renewal?.phase).toBe("operate");
      expect(renewal?.dependsOn).toContain(initial?.item.id);
      expect(
        matches(p, "Obtain Calimesa home occupation approval before the business license")?.description,
      ).toContain("after the approved home permit takes effect");
    });

    it("does not treat a general business license as permission to use commercial premises", () => {
      const p = { ...location("San Jacinto"), homeBased: false };
      expect(
        matches(p, "Check San Jacinto’s occupancy approval before moving into a business space")?.description,
      ).toContain("is not permission");
      expect(
        matches(
          { ...location("Adelanto"), homeBased: false },
          "Check Adelanto Planning’s commercial-site zoning clearance",
        )?.description,
      ).toContain("This is not the business license");
    });
  });
}
