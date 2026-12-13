// Generates schema/business-profile.schema.json from the BusinessProfile type in src/types.ts, so the type is the
// single source of truth for the property list, descriptions and per-field constraints. Constraints are JSDoc tags:
// @minimum, @maximum, @minLength, @pattern, `@asType integer`, and `@ref <name>` (a `$defs` entry of common.schema.json).
// Rules a type cannot express (the `required` list, `anyOf`, conditional `allOf`) live in scripts/schema-envelopes/.
//   node scripts/gen-schema.mjs          rewrite the schema
//   node scripts/gen-schema.mjs --check  exit 1 when the committed schema is out of date
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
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

const check = process.argv.includes("--check");
let stale = false;
for (const target of TARGETS) {
  const file = join(root, target.out);
  const json = JSON.stringify(await build(target));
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
