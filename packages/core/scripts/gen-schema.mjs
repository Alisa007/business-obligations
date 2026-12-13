// Generates schema/condition.schema.json from the leaf rules in src/condition-meta.ts (which fields a condition can read,
// with which operators and values), so the schema and `validateCondition` cannot disagree.
// Generates schema/business-profile.schema.json from the BusinessProfile type in src/types.ts, so the type is the
// single source of truth for the property list, descriptions and per-field constraints. Constraints are JSDoc tags:
// @minimum, @maximum, @minLength, @pattern, `@asType integer`, and `@ref <name>` (a `$defs` entry of common.schema.json).
// Rules a type cannot express (the `required` list, `anyOf`, conditional `allOf`) live in scripts/schema-envelopes/.
//   node scripts/gen-schema.mjs          rewrite the schema
//   node scripts/gen-schema.mjs --check  exit 1 when the committed schema is out of date
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build as bundle } from "esbuild";
import { createGenerator } from "ts-json-schema-generator";
import { format, resolveConfig } from "prettier";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const COMMON = "common.schema.json#/$defs/";

const TARGETS = [
  { type: "BusinessProfile", envelope: "business-profile", out: "schema/business-profile.schema.json" },
];

/** Rewrites generator output into the repo's schema style: shared `$defs` refs, no redundant `type` next to a ref. */
function tidy(node) {
  if (Array.isArray(node)) {
    return node.map(tidy);
  }
  if (node === null || typeof node !== "object") {
    return node;
  }
  const out = {};
  for (const [k, v] of Object.entries(node)) {
    out[k] = k === "properties" ? mapValues(v, tidy) : tidy(v);
  }
  if (typeof out.$ref === "string" && !out.$ref.includes("#")) {
    out.$ref = COMMON + out.$ref;
    delete out.type;
  }
  if ((out.enum || "const" in out) && out.type === "string") {
    delete out.type;
  }
  return out;
}
const mapValues = (o, f) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v)]));

/** Inlines `#/definitions/X` references so each schema file is self-contained. */
function inline(node, defs) {
  if (Array.isArray(node)) {
    return node.map((n) => inline(n, defs));
  }
  if (node === null || typeof node !== "object") {
    return node;
  }
  if (typeof node.$ref === "string" && node.$ref.startsWith("#/definitions/")) {
    const { $ref, ...rest } = node;
    return { ...inline(defs[$ref.slice("#/definitions/".length)], defs), ...inline(rest, defs) };
  }
  return mapValues(node, (v) => inline(v, defs));
}

async function build({ type, envelope }) {
  const gen = createGenerator({
    path: join(root, "src/types.ts"),
    tsconfig: join(root, "tsconfig.json"),
    type,
    skipTypeCheck: true,
    expose: "all",
    topRef: true,
    extraTags: ["ref"],
  });
  const raw = gen.createSchema(type);
  const body = inline(raw.definitions[type], raw.definitions);
  const env = JSON.parse(readFileSync(join(root, "scripts/schema-envelopes", `${envelope}.json`), "utf8"));
  const {
    $schema,
    $id,
    title,
    description,
    type: t,
    required,
    anyOf,
    additionalProperties,
    allOf,
    ...restEnv
  } = env;
  const props = tidy(body).properties;
  const schema = {
    $schema,
    $id,
    title,
    description,
    type: t,
    required,
    anyOf,
    additionalProperties,
    properties: props,
    allOf,
    ...restEnv,
  };
  return schema;
}

/** Loads src/condition-meta.ts, bundled so the script can read TypeScript. */
async function loadConditionMeta() {
  const out = await bundle({
    entryPoints: [join(root, "src/condition-meta.ts")],
    bundle: true,
    format: "esm",
    write: false,
    logLevel: "error",
  });
  const code = out.outputFiles[0].text;
  return import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);
}

const valueSchema = (rule) => {
  const one = (extra) => (rule.oneOf ? { enum: [...rule.oneOf] } : extra);
  switch (rule.value) {
    case "number":
      return { type: "number" };
    case "integer":
      return { type: "integer" };
    case "boolean":
      return { type: "boolean" };
    case "string":
      return one({ type: "string", minLength: 1 });
    case "string[]":
      return { type: "array", minItems: 1, uniqueItems: true, items: one({ type: "string", minLength: 1 }) };
    case "prefixes":
      return {
        type: "array",
        minItems: 1,
        uniqueItems: true,
        items: { type: "string", pattern: "^\\d{2,6}$" },
      };
  }
};

async function buildCondition() {
  const { leafRules, CONDITION_GROUPS } = await loadConditionMeta();
  const list = (key) => ({
    type: "object",
    additionalProperties: false,
    required: [key],
    properties: { [key]: { type: "array", minItems: 1, items: { $ref: "#/$defs/condition" } } },
  });
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: "https://github.com/Alisa007/business-obligations/schema/condition.schema.json",
    title: "Condition",
    description:
      "When an item applies, as a tree: a comparison of one profile field, a named group, or all / any / not over other conditions. Generated from src/condition-meta.ts by scripts/gen-schema.mjs.",
    $ref: "#/$defs/condition",
    $defs: {
      condition: {
        anyOf: [
          { $ref: "#/$defs/comparison" },
          { $ref: "#/$defs/group" },
          { $ref: "#/$defs/all" },
          { $ref: "#/$defs/any" },
          { $ref: "#/$defs/not" },
        ],
      },
      group: {
        type: "object",
        additionalProperties: false,
        required: ["group"],
        properties: { group: { enum: [...CONDITION_GROUPS] } },
      },
      all: list("all"),
      any: list("any"),
      not: {
        type: "object",
        additionalProperties: false,
        required: ["not"],
        properties: { not: { $ref: "#/$defs/condition" } },
      },
      comparison: {
        anyOf: leafRules().map((rule) => ({
          type: "object",
          additionalProperties: false,
          required: ["field", "op", "value"],
          properties: {
            field: rule.fields.length === 1 ? { const: rule.fields[0] } : { enum: rule.fields },
            op: rule.ops.length === 1 ? { const: rule.ops[0] } : { enum: rule.ops },
            value: valueSchema(rule),
          },
        })),
      },
    },
  };
}

const check = process.argv.includes("--check");
let stale = false;
const GENERATED = [
  ...TARGETS.map((t) => ({ out: t.out, build: () => build(t) })),
  { out: "schema/condition.schema.json", build: buildCondition },
];
for (const target of GENERATED) {
  const file = join(root, target.out);
  const json = JSON.stringify(await target.build());
  const prettierCfg = (await resolveConfig(file)) ?? {};
  const text = await format(json, { ...prettierCfg, parser: "json", filepath: file });
  if (check) {
    if (readFileSync(file, "utf8") !== text) {
      console.error(`${target.out} is out of date: run "npm run gen:schema" in packages/core`);
      stale = true;
    }
  } else {
    writeFileSync(file, text);
    console.log(`wrote ${target.out}`);
  }
}
process.exit(stale ? 1 : 0);
