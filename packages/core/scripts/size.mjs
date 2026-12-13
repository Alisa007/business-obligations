// Fails when the built bundles exceed their gzip budgets. Run after `npm run build`.
// A budget covers an entry together with every chunk it imports (the build splits shared code into chunks), each
// file gzipped on its own, which is roughly what a browser downloads.
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { gzipSync } from "node:zlib";

/** Files an entry imports, itself included, following static relative imports and re-exports. */
function graph(entry) {
  const seen = new Set();
  const visit = (file) => {
    if (seen.has(file)) {
      return;
    }
    seen.add(file);
    for (const m of readFileSync(file, "utf8").matchAll(/(?:from|import)\s*["'](\.[^"']+)["']/g)) {
      const target = resolve(dirname(file), m[1]);
      if (existsSync(target)) {
        visit(target);
      }
    }
  };
  visit(resolve(entry));
  return [...seen];
}

const budgets = [
  {
    file: "dist/index.js",
    // Local data grows with every county and city researched, so the budget leaves room for it. If the data outgrows
    // this, load it per state through `business-obligations/local/*`, like the ZIP lookup.
    maxGzipKb: 1000,
    note: "core engine with all 51 jurisdictions' data and the seeded cities and counties",
  },
  {
    file: "dist/zip.js",
    maxGzipKb: 450,
    note: "ZIP -> city/county/state lookup (subpath, loaded on demand)",
  },
  {
    file: "dist/locales/es.js",
    maxGzipKb: 1000,
    note: "Spanish catalog: labels, rule text and the text of every bundled state, city and county item (subpath, loaded on demand)",
  },
  {
    file: "dist/naics.js",
    maxGzipKb: 40,
    note: "NAICS code search (subpath, loaded on demand)",
  },
];

let failed = false;
for (const b of budgets) {
  const files = graph(b.file);
  const raw = { length: files.reduce((n, f) => n + readFileSync(f).length, 0) };
  const gz = files.reduce((n, f) => n + gzipSync(readFileSync(f)).length, 0);
  const kb = (n) => (n / 1024).toFixed(1);
  const ok = gz / 1024 <= b.maxGzipKb;
  if (!ok) {
    failed = true;
  }
  console.log(
    `${ok ? "ok  " : "FAIL"} ${b.file}: ${kb(raw.length)} KB raw, ${kb(gz)} KB gzip (budget ${b.maxGzipKb} KB) — ${b.note}`,
  );
}
// Tree-shaking: a consumer importing one small function must not drag in the rule and place data.
// A new top-level call or array spread over data keeps it alive; mark such calls `/* @__PURE__ */`.
const { build } = await import("esbuild");
const shaken = await build({
  stdin: {
    contents: 'export { nextDueDate, dueToRRule } from "./dist/index.js";',
    resolveDir: process.cwd(),
  },
  bundle: true,
  minify: true,
  format: "esm",
  write: false,
  logLevel: "error",
});
const shakenKb = shaken.outputFiles[0].contents.length / 1024;
const shakenOk = shakenKb <= 20;
if (!shakenOk) {
  failed = true;
}
console.log(
  `${shakenOk ? "ok  " : "FAIL"} tree-shaking: importing nextDueDate + dueToRRule bundles to ${shakenKb.toFixed(1)} KB (budget 20 KB)`,
);

process.exit(failed ? 1 : 0);
