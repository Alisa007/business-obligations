import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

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
