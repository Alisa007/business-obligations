import { readdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { defineConfig } from "tsup";

export default defineConfig([
  {
    entry: {
      index: "src/index.ts",
      zip: "src/zip-entry.ts",
      naics: "src/naics-entry.ts",
      "locales/index": "src/locales/index.ts",
      "locales/en": "src/locales/en.ts",
      "locales/es": "src/locales/es/index.ts",
      "local/index": "src/local/index.ts",
      ...Object.fromEntries(
        readdirSync("src/local")
          .filter((f) => /^[A-Z]{2}\.ts$/.test(f))
          .map((f) => [`local/${f.slice(0, 2)}`, `src/local/${f}`]),
      ),
    },
    format: ["esm", "cjs"],
    dts: true,
    clean: true,
    sourcemap: true,
    esbuildPlugins: [
      {
        name: "compact-local-data",
        setup(build) {
          build.onLoad(
            { filter: /[\\/]data[\\/](cities|counties)[\\/][A-Z]{2}\.json$/ },
            async ({ path }) => {
              const data: unknown = JSON.parse(await readFile(path, "utf8"));
              const payload = JSON.stringify(JSON.stringify(data));
              return { contents: `export default /* @__PURE__ */ JSON.parse(${payload});`, loader: "js" };
            },
          );
        },
      },
    ],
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
  },
]);
