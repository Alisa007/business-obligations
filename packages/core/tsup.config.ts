import { readdirSync } from "node:fs";
import { defineConfig } from "tsup";
import { compactLocalData, compactMessages } from "./tsup.dedupe";

export default defineConfig([
  {
    entry: {
      index: "src/index.ts",
      zip: "src/zip-entry.ts",
      naics: "src/naics-entry.ts",
      "local/index": "src/local/index.ts",
      ...Object.fromEntries(
        readdirSync("src/local")
          .filter((f) => /^[A-Z]{2}\.ts$/.test(f))
          .map((f) => [`local/${f.slice(0, 2)}`, `src/local/${f}`]),
      ),
    },
    format: ["esm"],
    dts: true,
    clean: true,
    sourcemap: true,
    esbuildOptions(options) {
      // Shorten local bindings while preserving purity annotations for downstream tree shaking.
      options.minifyIdentifiers = true;
      // Emit the same localized text without redundant ASCII escape sequences.
      options.charset = "utf8";
    },
    esbuildPlugins: [compactLocalData(import.meta.dirname), compactMessages()],
    target: "es2022",
  },
  {
    // The opt-in locale entry points do not need the core index's preserved pure annotations.
    // Keep whitespace minification here so core consumers can still tree-shake all bundled data.
    entry: {
      "locales/index": "src/locales/index.ts",
      "locales/en": "src/locales/en.ts",
      "locales/es": "src/locales/es/index.ts",
    },
    format: ["esm"],
    dts: true,
    clean: false,
    sourcemap: true,
    esbuildOptions(options) {
      options.minifyIdentifiers = true;
      options.minifyWhitespace = true;
      options.charset = "utf8";
    },
    esbuildPlugins: [compactMessages()],
    target: "es2022",
  },
  {
    entry: { cli: "src/cli.ts" },
    format: ["esm"],
    platform: "node",
    target: "node20",
    clean: false,
    sourcemap: false,
    // Self-contained executable: the ZIP data is bundled so `--zip` works without extra files.
    noExternal: [/.*/],
    esbuildPlugins: [compactLocalData(import.meta.dirname), compactMessages()],
  },
]);
