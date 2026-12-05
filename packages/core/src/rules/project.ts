import type { ItemDraft, ResolvedProfile, Rule } from "../types";

type Work = NonNullable<ResolvedProfile["projectTypes"]>[number];

const has = (p: ResolvedProfile, ...work: Work[]) => !!p.projectTypes?.some((t) => work.includes(t));

const CHECKED = "2026-12-04";

const draft = (
  item: Pick<ItemDraft, "title" | "category" | "authority" | "description" | "reason"> & {
    url: string;
    jurisdiction: ItemDraft["jurisdiction"];
    state?: string;
  },
): ItemDraft => ({
  ...item,
  frequency: "per_event",
  url: [item.url],
  provenance: { confidence: "checked", checkedOn: CHECKED, sources: [item.url] },
});

type Field = NonNullable<Rule["inputs"]>[number];

const inputs = (...more: Field[]): Field[] => {
  const common: Field[] = ["state", "city", "county", "projectTypes"];
  return common.concat(more);
};

/** Rules driven by the details of a construction project. They add nothing unless `projectTypes` is given. */
export const projectRules: Rule[] = /* @__PURE__ */ (() =>
  [
    {
      id: "project.building-permit",
      description: "Building permit and inspections for the project",
      inputs: inputs(),
      when: (p) => !!p.projectTypes?.length,
      items: (p) => ({
        title: `Confirm the permits and inspections for your project with ${p.city}`,
        category: "permit",
        jurisdiction: "city",
        state: p.state,
        authority: `${p.city} (${p.county} County) building department`,
        description:
          "Ask the building department which permits this work needs and which inspections must pass before work is covered up or the building is used.",
        frequency: "per_event",
        kind: "prompt",
        reason: "A construction project is planned",
      }),
    },
    {
      id: "project.lead-safe",
      description: "EPA lead-safe work in pre-1978 homes and child care",
      inputs: inputs("buildingYearBuilt", "buildingUse", "disturbsPaint"),
      when: (p) =>
        !!p.projectTypes?.length &&
        p.disturbsPaint === true &&
        (p.buildingYearBuilt ?? Infinity) < 1978 &&
        (p.buildingUse === "residential" || p.buildingUse === "child_care"),
      items: () =>
        draft({
          title: "Use an EPA lead-safe certified firm and renovator for this work",
          category: "license",
          jurisdiction: "federal",
          authority: "U.S. Environmental Protection Agency",
          description:
            "Paid work that disturbs painted surfaces in homes, child care facilities and preschools built before 1978 needs EPA certification and trained workers.",
          url: "https://www.epa.gov/lead/renovation-repair-and-painting-program",
          reason: "The work disturbs paint in a pre-1978 home or child care building",
        }),
    },
    {
      id: "project.asbestos-notification",
      description: "Asbestos NESHAP notification before demolition or renovation",
      inputs: inputs("buildingUse"),
      when: (p) => has(p, "demolition", "alteration"),
      items: () =>
        draft({
          title: "Check the asbestos notice required before demolition or renovation",
          category: "filing",
          jurisdiction: "federal",
          authority: "U.S. Environmental Protection Agency or its delegated agency",
          description:
            "The asbestos NESHAP requires notice before any demolition, and before renovations above a threshold amount of regulated asbestos material. Some residential buildings are exempt.",
          url: "https://www.epa.gov/asbestos/overview-asbestos-national-emission-standards-hazardous-air-pollutants-neshap",
          reason: "The project includes demolition or alteration",
        }),
    },
    {
      id: "project.safety-training",
      description: "Construction safety instruction for employees",
      inputs: inputs("employeeCount"),
      when: (p) => !!p.projectTypes?.length && p.hasEmployees,
      items: () =>
        draft({
          title: "Train employees on construction site hazards",
          category: "recordkeeping",
          jurisdiction: "federal",
          authority: "Occupational Safety and Health Administration",
          description:
            "Construction employers instruct each employee to recognize and avoid unsafe conditions and on the rules that apply to the work (29 CFR 1926.21).",
          url: "https://www.osha.gov/laws-regs/regulations/standardnumber/1926/1926.21",
          reason: "Employees work on a construction project",
        }),
    },
    {
      id: "project.ca-dig-notice",
      description: "California excavation notice",
      inputs: inputs(),
      when: (p) => p.state === "CA" && has(p, "excavation", "new_construction"),
      items: () =>
        draft({
          title: "Notify the 811 center at least two working days before digging",
          category: "filing",
          jurisdiction: "state",
          state: "CA",
          authority: "California Division of Occupational Safety and Health",
          description:
            "Before excavating, advise the regional notification center at least 2 working days ahead (title 8, section 1541).",
          url: "https://www.dir.ca.gov/title8/1541.html",
          reason: "The project involves digging",
        }),
    },
    {
      id: "project.ca-dosh-permit",
      description: "Cal/OSHA permit for deep excavation and tall demolition",
      inputs: inputs(),
      when: (p) => p.state === "CA" && has(p, "excavation", "demolition"),
      items: () =>
        draft({
          title: "Check whether the work needs a Cal/OSHA permit",
          category: "permit",
          jurisdiction: "state",
          state: "CA",
          authority: "California Division of Occupational Safety and Health",
          description:
            "Cal/OSHA permits cover trenches 5 feet or deeper that people enter and demolition of structures more than 36 feet high, among other work (title 8, section 341).",
          url: "https://www.dir.ca.gov/title8/341.html",
          reason: "The project involves excavation or demolition",
        }),
    },
  ] satisfies Rule[])();
