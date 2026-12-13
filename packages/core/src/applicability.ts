import { canonicalActivity } from "./activities";
import { CONDITION_GROUPS } from "./enums";
import { CONDITION_NODES, leafRules } from "./condition-meta";
import { GROUPS, type ConditionGroup } from "./groups";
import { normalizeCity, normalizeCounty } from "./names";
import type { Applicability, Condition, ResolvedProfile } from "./types";

/** Fields compared by name, so "Berkeley", "berkeley" and "City of Berkeley" are the same place. */
const NORMALIZED: Partial<Record<string, (s: string) => string>> = {
  city: normalizeCity,
  county: normalizeCounty,
  activities: canonicalActivity,
};

const same = (field: string, a: unknown, b: unknown) => {
  const normalize = NORMALIZED[field];
  return normalize && typeof a === "string" && typeof b === "string"
    ? normalize(a) === normalize(b)
    : a === b;
};

const isLeaf = (c: Condition): c is Applicability => "field" in c;

/** Returns a data-authoring error when a leaf condition cannot be evaluated from a profile field. */
export function validateApplicability(c: Applicability): string | undefined {
  const rules = leafRules().filter((r) => r.fields.includes(c.field));
  if (rules.length === 0) {
    return `field "${c.field}" cannot be used in a condition`;
  }
  const rule = rules.find((r) => r.ops.includes(c.op));
  if (!rule) {
    return `field "${c.field}" does not support the operator "${c.op}" (use ${[...new Set(rules.flatMap((r) => r.ops))].join(", ")})`;
  }
  const { value } = c;
  const check = (v: unknown): string | undefined => {
    if (rule.value === "number" || rule.value === "integer") {
      return typeof v !== "number" || !Number.isFinite(v)
        ? `field "${c.field}" requires a number`
        : rule.value === "integer" && !Number.isInteger(v)
          ? `field "${c.field}" requires an integer value`
          : undefined;
    }
    if (rule.value === "boolean") {
      return typeof v === "boolean" ? undefined : `field "${c.field}" requires true or false`;
    }
    if (typeof v !== "string") {
      return `field "${c.field}" requires a string`;
    }
    if (rule.value === "prefixes" && !/^\d{2,6}$/.test(v)) {
      return `"${v}" is not a NAICS prefix of 2 to 6 digits`;
    }
    return rule.oneOf && !rule.oneOf.includes(v) ? `"${v}" is not a valid value for "${c.field}"` : undefined;
  };
  if (rule.value === "string[]" || rule.value === "prefixes") {
    return !Array.isArray(value) || value.length === 0
      ? `operator "${c.op}" requires a non-empty list`
      : value.map(check).find(Boolean);
  }
  return Array.isArray(value) ? `operator "${c.op}" requires a single value` : check(value);
}

/** Returns a data-authoring error when a condition tree is malformed or names something unknown. */
export function validateCondition(c: Condition): string | undefined {
  const keys = Object.keys(c);
  const node = CONDITION_NODES.find((n) => n in c);
  if (!node) {
    return isLeaf(c) ? validateApplicability(c) : `unknown condition ${JSON.stringify(c)}`;
  }
  if (keys.length !== 1) {
    return `a "${node}" condition has no other keys`;
  }
  if ("group" in c) {
    return (CONDITION_GROUPS as readonly string[]).includes(c.group)
      ? undefined
      : `unknown group "${c.group}"`;
  }
  if ("not" in c) {
    return validateCondition(c.not);
  }
  const list = "all" in c ? c.all : (c as { any: Condition[] }).any;
  if (!Array.isArray(list) || list.length === 0) {
    return `"${node}" requires a non-empty list`;
  }
  return list.map(validateCondition).find(Boolean);
}

/** True when a profile field satisfies one leaf condition. A list-valued field (such as `activities`) matches when any entry does. */
export function holds(c: Applicability, p: ResolvedProfile): boolean {
  const actual = c.field.startsWith("place.")
    ? (p.place as Record<string, unknown>)[c.field.slice("place.".length)]
    : (p as unknown as Record<string, unknown>)[c.field];
  if (actual === undefined || actual === null) {
    return c.op === "!=";
  }
  const values = Array.isArray(actual) ? actual : [actual];
  switch (c.op) {
    case "==":
      return values.some((v) => same(c.field, v, c.value));
    case "!=":
      return !values.some((v) => same(c.field, v, c.value));
    case "in":
      return (
        Array.isArray(c.value) && values.some((v) => (c.value as unknown[]).some((w) => same(c.field, v, w)))
      );
    case "startsWith":
      return (
        Array.isArray(c.value) &&
        values.some(
          (v) => typeof v === "string" && (c.value as string[]).some((prefix) => v.startsWith(prefix)),
        )
      );
    case ">=":
      return typeof actual === "number" && typeof c.value === "number" && actual >= c.value;
    case ">":
      return typeof actual === "number" && typeof c.value === "number" && actual > c.value;
    case "<=":
      return typeof actual === "number" && typeof c.value === "number" && actual <= c.value;
    case "<":
      return typeof actual === "number" && typeof c.value === "number" && actual < c.value;
  }
}

/** True when the profile satisfies the condition; an absent condition is always satisfied. */
export function satisfies(c: Condition | undefined, p: ResolvedProfile): boolean {
  if (!c) {
    return true;
  }
  if ("all" in c) {
    return c.all.every((x) => satisfies(x, p));
  }
  if ("any" in c) {
    return c.any.some((x) => satisfies(x, p));
  }
  if ("not" in c) {
    return !satisfies(c.not, p);
  }
  if ("group" in c) {
    return GROUPS[c.group as ConditionGroup](p);
  }
  return holds(c, p);
}

/** Every leaf condition of a tree, in order. */
export function leaves(c: Condition | undefined): Applicability[] {
  if (!c) {
    return [];
  }
  if ("all" in c) {
    return c.all.flatMap(leaves);
  }
  if ("any" in c) {
    return c.any.flatMap(leaves);
  }
  if ("not" in c) {
    return leaves(c.not);
  }
  return "group" in c ? [] : [c];
}

/** Whether the tree names the group anywhere. */
export function usesGroup(c: Condition | undefined, name: ConditionGroup): boolean {
  if (!c) {
    return false;
  }
  if ("all" in c) {
    return c.all.some((x) => usesGroup(x, name));
  }
  if ("any" in c) {
    return c.any.some((x) => usesGroup(x, name));
  }
  if ("not" in c) {
    return usesGroup(c.not, name);
  }
  return "group" in c && c.group === name;
}

/** The NAICS prefix of the tree that the code starts with, for explaining why an industry item applies. */
export function matchedNaicsPrefix(c: Condition | undefined, naics: string): string | undefined {
  return leaves(c)
    .filter((leaf) => leaf.field === "naics" && leaf.op === "startsWith" && Array.isArray(leaf.value))
    .flatMap((leaf) => leaf.value as string[])
    .find((prefix) => naics.startsWith(prefix));
}
