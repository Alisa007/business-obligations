import { ACTIVITIES } from "./activities";
import { CONDITION_GROUPS, PLACE_FACTS } from "./enums";
import { PROFILE_ENUMS, PROFILE_FIELD_KINDS } from "./validate";

/**
 * What a condition on each profile field may say: which operators, and which values. The runtime check
 * (`validateCondition`) and `schema/condition.schema.json` are both built from this list, so they cannot disagree.
 */
export interface LeafRule {
  fields: string[];
  ops: string[];
  value: "number" | "integer" | "boolean" | "string" | "string[]" | "prefixes";
  /** The only values allowed, for an enumerated field. */
  oneOf?: readonly string[];
}

export const COMPARISONS = [">=", ">", "<=", "<", "==", "!="] as const;
export const OPERATORS = [...COMPARISONS, "in", "startsWith"] as const;

const fieldsOf = (...kinds: string[]) =>
  Object.entries(PROFILE_FIELD_KINDS)
    .filter(([name, kind]) => kinds.includes(kind) && !(name in PROFILE_ENUMS))
    .map(([name]) => name);

/** The rules of every leaf condition. */
export function leafRules(): LeafRule[] {
  const rules: LeafRule[] = [
    { fields: fieldsOf("number"), ops: [...COMPARISONS], value: "number" },
    { fields: fieldsOf("integer"), ops: [...COMPARISONS], value: "integer" },
    { fields: fieldsOf("boolean"), ops: ["==", "!="], value: "boolean" },
    { fields: ["naics"], ops: ["startsWith"], value: "prefixes" },
    { fields: PLACE_FACTS.map((f) => `place.${f}`), ops: ["==", "!="], value: "boolean" },
  ];
  const free = fieldsOf("string", "stringArray").filter((f) => f !== "activities");
  rules.push(
    { fields: free, ops: ["==", "!="], value: "string" },
    { fields: free, ops: ["in"], value: "string[]" },
  );
  const enums: Record<string, readonly string[]> = { ...PROFILE_ENUMS, activities: ACTIVITIES };
  for (const [field, values] of Object.entries(enums)) {
    rules.push(
      { fields: [field], ops: ["==", "!="], value: "string", oneOf: values },
      { fields: [field], ops: ["in"], value: "string[]", oneOf: values },
    );
  }
  return rules;
}

/** The node kinds of a condition tree besides a leaf comparison. */
export const CONDITION_NODES = ["group", "all", "any", "not"] as const;
export { CONDITION_GROUPS };
