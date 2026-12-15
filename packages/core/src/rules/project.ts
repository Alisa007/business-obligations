import { countyLabel } from "../jurisdiction";
import { PROJECT_ITEMS, type ProjectItem } from "../data/projects";
import { leaves, satisfies } from "../applicability";
import type { Rule } from "../types";

type Field = NonNullable<Rule["inputs"]>[number];

const inputs = (...more: Field[]): Field[] => {
  const common: Field[] = ["state", "city", "county", "projectTypes"];
  return common.concat(more);
};

/** Profile fields a condition reads, as the rule's inputs; a named group is read from the fields it tests. */
const GROUP_INPUTS: Record<string, Field[]> = { employees: ["employeeCount"] };

function groupsOf(c: ProjectItem["appliesWhen"]): string[] {
  const text = JSON.stringify(c);
  return Object.keys(GROUP_INPUTS).filter((g) => text.includes(`"group":"${g}"`));
}

/** One rule per item of `data/projects.json`, with the id `project.<id>`. */
const dataRules: Rule[] = /* @__PURE__ */ PROJECT_ITEMS.map((it) => ({
  id: `project.${it.id}`,
  description: it.title,
  inputs: [
    ...new Set<Field>([
      "state",
      "city",
      "county",
      "projectTypes",
      ...leaves(it.appliesWhen).map((c) => c.field as Field),
      ...groupsOf(it.appliesWhen).flatMap((g) => GROUP_INPUTS[g]!),
    ]),
  ],
  when: (p) => satisfies(it.appliesWhen, p),
  items: () => ({
    title: it.title,
    category: it.category,
    jurisdiction: it.jurisdiction,
    ...(it.state ? { state: it.state } : {}),
    authority: it.authority,
    description: it.description,
    ...(it.verified.level ? { kind: "prompt" as const } : {}),
    reason: it.reason,
    frequency: "per_event" as const,
    url: it.url,
    provenance: { confidence: "checked" as const, checkedOn: it.verified.on, sources: it.url },
  }),
}));

/** Rules driven by the details of a construction project. They add nothing unless `projectTypes` is given. */
const buildingPermit: Rule[] = /* @__PURE__ */ (() =>
  [
    {
      id: "project.building-permit",
      description: "Building permit and inspections for the project",
      inputs: inputs("inUnincorporatedArea"),
      when: (p) => !!p.projectTypes?.length,
      items: (p) => {
        const county = countyLabel(p.county, p.state);
        const unincorporated = p.inUnincorporatedArea === true;
        const authority = unincorporated
          ? `${county} building department`
          : `${p.city} (${county}) building department`;
        return {
          title: `Confirm the permits and inspections for your project with ${unincorporated ? county : p.city}`,
          category: "permit",
          jurisdiction: unincorporated ? "county" : "city",
          state: p.state,
          authority,
          description:
            "Ask the building department which permits this work needs and which inspections must pass before work is covered up or the building is used.",
          frequency: "per_event",
          kind: "prompt",
          reason: "A construction project is planned",
          ...(p.state === "CA"
            ? {
                url: [
                  "https://www.cslb.ca.gov/Consumers/Hire_a_Contractor/Building_Permit_Requirements.aspx",
                ],
              }
            : {}),
        };
      },
    },
  ] satisfies Rule[])();

export const projectRules: Rule[] = /* @__PURE__ */ (() => [...buildingPermit, ...dataRules])();
