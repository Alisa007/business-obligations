import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import { describe, expect, it } from "vitest";

// california-construction-waste-242.test.ts
{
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
}

// california-construction-waste-243.test.ts
{
  const cases = [
    [
      "Woodland",
      "Yolo",
      "county",
      "Check Yolo County’s diversion plan before the permit",
      "Central Landfill",
      "https://www.yolocounty.gov/government/general-government-departments/community-services/integrated-waste-management-division/central-landfill/construction-demolition-recycling",
    ],
    [
      "Fairfield",
      "Solano",
      "county",
      "Check Solano County’s recycling plan and ticket requirements",
      "facility tickets",
      "https://www.solanocounty.gov/government/resource-management/planning-services/environmental-management-sustainability/garbage-recycling/construction-demolition-debris-program",
    ],
    [
      "Stockton",
      "San Joaquin",
      "county",
      "File San Joaquin County’s diversion plan and final report",
      "30 days of final inspection",
      "https://www.sjgov.org/department/pwk/solid-waste/how-do-i-recycle-or-dispose-/construction-and-demolition-diversion-program",
    ],
    [
      "Modesto",
      "Stanislaus",
      "county",
      "Document Stanislaus County’s construction waste diversion",
      "weight or volume",
      "https://www.stancounty.com/planning/guidelines/construction_waste_disposal_and_recycling.pdf",
    ],
    [
      "Visalia",
      "Tulare",
      "county",
      "File Tulare County’s debris reuse plan and closeout report",
      "remaining debris",
      "https://tularecounty.ca.gov/solid-waste/construction-demolition-debris",
    ],
    [
      "Fresno",
      "Fresno",
      "county",
      "Use Fresno County’s waste plan and waste logs",
      "Resources Division",
      "https://www.fresnocountyca.gov/files/sharedassets/county/v/1/vision-files/files/35152-construction-demolition-requirement.pdf",
    ],
    [
      "Riverside",
      "Riverside",
      "county",
      "Complete Riverside County’s debris clearance and Form C",
      "Form C",
      "https://rcwaste.rivco.gov/planning-services-overview/construction-and-demolition",
    ],
    [
      "Salinas",
      "Monterey",
      "county",
      "Check Monterey County’s debris diversion and hauler district",
      "service district",
      "https://www.countyofmonterey.gov/home/showpublisheddocument/141756/639108241524870000",
    ],
    [
      "San Luis Obispo",
      "San Luis Obispo",
      "county",
      "Save receipts for San Luis Obispo County’s 75% diversion check",
      "75% local",
      "https://www.slocounty.ca.gov/departments/planning-building/how-to-apply-for-a-permit-in-unincorporated-slo-co/building-construction/support-services/construction-permit-support-services/recycling-receipts",
    ],
    [
      "Pleasanton",
      "Alameda",
      "city",
      "Get Pleasanton’s Green Halo plan approved before inspections",
      "90% reuse",
      "https://www.cityofpleasantonca.gov/assets/our-government/community-development/handouts/waste-management-plan-requirements-green-halo-updated-9-2022.pdf",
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
        expect(find({ ...base, projectTypes: ["demolition"] })).toBeDefined();
        expect(
          buildCalendar(project, { from: "2027-01-01", to: "2027-12-31" }).events.some(
            (event) => event.title === title,
          ),
        ).toBe(false);
      },
    );

    it("does not combine the City of Fresno collector rules with the county waste logs", () => {
      const base: BusinessProfile = {
        state: "CA",
        city: "Fresno",
        county: "Fresno",
        entityType: "llc",
        projectTypes: ["new_construction"],
      };
      const titles = (rural: boolean) =>
        evaluate({ ...base, inUnincorporatedArea: rural }).items.map((item) => item.title);
      const cityTitle = "Use Fresno’s construction debris recycling route";
      expect(titles(false)).toContain(cityTitle);
      expect(titles(false)).not.toContain(cases[5][3]);
      expect(titles(true)).not.toContain(cityTitle);
      expect(titles(true)).toContain(cases[5][3]);
    });
  });
}

// california-construction-waste-313.test.ts
{
  const cases = [
    [
      "Fremont",
      "Alameda",
      "Submit Fremont’s construction waste plan and final report",
      "https://www.fremont.gov/government/departments/environmental-services/construction-demolition-debris",
      "new_construction",
      "$200,000",
    ],
    [
      "Sunnyvale",
      "Santa Clara",
      "File Sunnyvale’s construction waste plan before permit approval",
      "https://www.sunnyvale.ca.gov/business-and-development/planning-and-building/construction-waste",
      "alteration",
      "50%",
    ],
    [
      "Orange",
      "Orange",
      "Report construction and demolition debris to the City of Orange",
      "https://www.cityoforange.org/our-city/departments/public-works/field-services-division/trash-recycling-and-organics/commercial",
      "demolition",
      "CR&R",
    ],
    [
      "San Francisco",
      "San Francisco",
      "Check San Francisco’s construction debris recovery plan",
      "https://www.sfenvironment.org/construction-demolition-requirements",
      "demolition",
      "75%",
    ],
    [
      "San Jose",
      "Santa Clara",
      "Check San José’s construction diversion deposit and refund",
      "https://www.sanjoseca.gov/your-government/departments-offices/environmental-services/recycling-garbage/construction-demolition-debris/building-permit-holders/construction-and-demolition-diversion-deposit-cddd",
      "alteration",
      "365 days",
    ],
    [
      "Pasadena",
      "Los Angeles",
      "File Pasadena’s construction waste plan and compliance report",
      "https://www.cityofpasadena.net/public-works/engineering-and-construction/construction-and-demolition-debris-recycling/",
      "new_construction",
      "separate city refund",
    ],
    [
      "Sacramento",
      "Sacramento",
      "Submit Sacramento’s building or wrecking waste plan",
      "https://www.cityofsacramento.gov/public-works/recycling-solid-waste/Commercialwasteservices/construction---demolition-recycling",
      "demolition",
      "0.04%",
    ],
    [
      "Santa Monica",
      "Los Angeles",
      "Submit Santa Monica’s construction waste plan in Waste Tracker",
      "https://www.santamonica.gov/process-explainers/how-to-recycle-construction-and-demolition-c-d-material",
      "new_construction",
      "70%",
    ],
    [
      "Palo Alto",
      "Santa Clara",
      "Check Palo Alto’s enhanced construction waste reduction standard",
      "https://www.paloalto.gov/Departments/Planning-Development-Services/Development-Services/Start-the-Permit-Process/Apply-for-a-Planning-Entitlement",
      "alteration",
      "80%",
    ],
    [
      "Oakland",
      "Alameda",
      "File Oakland’s construction recycling plan and final report",
      "https://www.oaklandca.gov/Planning-Building/Building-Construction-Permits-Inspections/Construction-and-Demolition/Construction-and-Demolition-Recycling/Construction-and-Demolition-Recycling-and-Requirements",
      "demolition",
      "demolition-only contractor",
    ],
  ] as const;
  const asOf = "2026-12-16";
  it.each(cases)(
    "shows %s's verified debris procedure only for the matching project",
    (city, county, title, source, projectType, marker) => {
      const profile: BusinessProfile = {
        state: "CA",
        city,
        county,
        entityType: "llc",
        projectTypes: [projectType],
      };
      const read = (p: BusinessProfile) =>
        evaluate({ ...p, isFormed: true }, { asOf }).items.find((x) => x.title === title);
      const item = read(profile);
      expect(item).toMatchObject({
        jurisdiction: "city",
        ruleId: "local.seeded-city",
        frequency: "per_event",
        url: expect.arrayContaining([source]),
        description: expect.stringContaining(marker),
      });
      if (!item?.description) {
        throw new Error("Missing local debris procedure");
      }
      expect(localizeText(item.title, es)).not.toBe(item.title);
      expect(localizeText(item.description, es)).not.toBe(item.description);
      expect(item.nextDue).toBeUndefined();
      expect(read({ ...profile, projectTypes: [] })).toBeUndefined();
      expect(read({ ...profile, inUnincorporatedArea: true })).toBeUndefined();
      expect(read({ ...profile, projectTypes: ["roofing"] })).toBeUndefined();
      expect(planLaunch(profile, { startDate: asOf }).steps.some((step) => step.item.title === title)).toBe(
        true,
      );
      expect(
        buildCalendar(profile, { from: asOf, to: "2027-12-31" }).events.some(
          (event) => event.title === title,
        ),
      ).toBe(false);
    },
  );
}
