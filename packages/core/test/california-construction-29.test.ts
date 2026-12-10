import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";

const profile: BusinessProfile = {
  entityType: "llc",
  state: "CA",
  city: "Fresno",
  county: "Fresno",
  naics: "236118",
  employeeCount: 2,
};
const plan = (overrides: Partial<BusinessProfile> = {}) =>
  evaluate({ ...profile, ...overrides }, { asOf: "2026-12-10" }).items;
const project = (id: string, overrides: Partial<BusinessProfile>) =>
  plan(overrides).find((item) => item.ruleId === `project.${id}`);
const card = (part: string, overrides?: Partial<BusinessProfile>) =>
  plan(overrides).find((item) => item.title.includes(part));

describe("construction compliance applicability and deadlines", () => {
  it("routes an explicitly unincorporated job to the county, not its postal city", () => {
    const work = { projectTypes: ["addition"] } satisfies Partial<BusinessProfile>;
    expect(project("building-permit", { ...work, inUnincorporatedArea: true })).toMatchObject({
      kind: "prompt",
      authority: "Fresno County building department",
      jurisdiction: "county",
    });
    expect(project("building-permit", { ...work, inUnincorporatedArea: false })).toMatchObject({
      authority: "Fresno (Fresno County) building department",
      jurisdiction: "city",
    });
    expect(
      project("building-permit", {
        ...work,
        state: "LA",
        city: "Shreveport",
        county: "Caddo Parish",
        inUnincorporatedArea: true,
      }),
    ).toMatchObject({ authority: "Caddo Parish building department", jurisdiction: "county" });
  });

  it("prompts for Cal/OSHA project permitting on potentially tall new structures and additions", () => {
    for (const type of ["new_construction", "addition", "demolition", "excavation"] as const) {
      const item = project("ca-dosh-permit", { projectTypes: [type] });
      expect(item?.kind).toBe("prompt");
      expect(item?.description).toContain("when complete");
    }
    expect(project("ca-dosh-permit", { projectTypes: ["electrical"] })).toBeUndefined();
    expect(
      project("ca-dosh-permit", {
        state: "NV",
        city: "Reno",
        county: "Washoe",
        projectTypes: ["new_construction"],
      }),
    ).toBeUndefined();
  });

  it("checks the federal asbestos facility scope instead of assuming every alteration requires a notice", () => {
    const item = project("asbestos-notification", {
      projectTypes: ["alteration"],
      buildingUse: "residential",
    });
    expect(item).toMatchObject({ kind: "prompt" });
    expect(item?.description).toContain("four or fewer units");
    expect(item?.description).toContain("grouped demolition");
  });

  it("checks paint-disturbance exemptions without telling exempt jobs to get certified", () => {
    const work = {
      projectTypes: ["alteration"],
      buildingYearBuilt: 1977,
      buildingUse: "child_care",
      disturbsPaint: true,
    } satisfies Partial<BusinessProfile>;
    const item = project("lead-safe", work);
    expect(item?.kind).toBe("prompt");
    expect(item?.description).toContain("6 square feet per interior room or 20 square feet outdoors");
    expect(item?.description).toContain("Window replacement");
    expect(project("lead-safe", { ...work, buildingYearBuilt: 1978 })).toBeUndefined();
    expect(project("lead-safe", { ...work, disturbsPaint: false })).toBeUndefined();
  });

  it("shows EPA firm renewal timing without inventing a certificate date", () => {
    const item = card("maintain EPA lead-safe firm certification");
    expect(item?.frequency).toBe("ongoing");
    expect(item?.deadline).toContain("90 days");
    expect(item?.description).toContain("five years");
    expect(
      buildCalendar(profile, { from: "2027-01-01", to: "2033-01-01" }).events.some((event) =>
        event.title.includes("maintain EPA lead-safe firm certification"),
      ),
    ).toBe(false);
  });

  it("correctly qualifies the LLC worker bond and excludes other entities", () => {
    const item = card("LLC employee/worker bond");
    expect(item?.description).toContain("does not apply while an existing license is officially inactive");
    expect(card("LLC employee/worker bond", { entityType: "sole_proprietorship" })).toBeUndefined();
  });

  it("shows the home improvement contract details, including who obtains permits", () => {
    const item = card("written home improvement contract");
    expect(item?.description).toContain("combined labor and materials");
    expect(item?.description).toContain("Identify who will obtain permits");
    expect(item?.description).toContain("qualifying bond exception");
  });

  it("shows the 10-working-day construction crew cadence only for employers", () => {
    expect(card("written construction Code of Safe Practices")?.description).toContain(
      "every 10 working days",
    );
    expect(card("written construction Code of Safe Practices", { employeeCount: 0 })).toBeUndefined();
  });

  it("distinguishes Cal/OSHA asbestos registration from temporary-worksite notice", () => {
    const item = card("Register with Cal/OSHA before removing asbestos");
    expect(item?.description).toContain("100 square feet");
    expect(item?.description).toContain("24 hours' notice");
    expect(item?.url).toContain("https://dir.ca.gov/Title8/341_9.html");
  });

  it("uses the stricter local construction debris standard when applicable", () => {
    const item = card("CALGreen and local construction debris");
    expect(item?.description).toContain("stricter local diversion standard");
    expect(item?.description).toContain("approved alternative compliance method");
  });
});
