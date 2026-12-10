import { describe, expect, it } from "vitest";
import { getComplianceItems, validateProfile, type BusinessProfile } from "../src";

const base: BusinessProfile = {
  entityType: "llc",
  state: "CA",
  city: "Fresno",
  county: "Fresno",
  employeeCount: 2,
};
const ids = (extra: Partial<BusinessProfile>) =>
  getComplianceItems({ ...base, ...extra })
    .map((i) => i.ruleId)
    .filter((id) => id.startsWith("project."))
    .sort();

describe("project rules", () => {
  it("add nothing without project types", () => {
    expect(ids({})).toEqual([]);
  });

  it("follow the work, the building and the paint", () => {
    expect(
      ids({
        projectTypes: ["alteration"],
        buildingYearBuilt: 1960,
        buildingUse: "residential",
        disturbsPaint: true,
      }),
    ).toEqual([
      "project.asbestos-notification",
      "project.building-permit",
      "project.lead-safe",
      "project.safety-training",
    ]);
    expect(
      ids({
        projectTypes: ["alteration"],
        buildingYearBuilt: 1990,
        buildingUse: "residential",
        disturbsPaint: true,
      }),
    ).not.toContain("project.lead-safe");
    expect(ids({ projectTypes: ["excavation"] })).toContain("project.ca-dig-notice");
  });

  it("rejects an unknown kind of work", () => {
    expect(validateProfile({ ...base, projectTypes: ["paving" as never] })).toHaveLength(1);
  });
});
