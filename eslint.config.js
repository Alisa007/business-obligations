import css from "@eslint/css";
import js from "@eslint/js";
import json from "@eslint/json";
import markdown from "@eslint/markdown";
import { defineConfig, globalIgnores } from "eslint/config";
import prettier from "eslint-plugin-prettier/recommended";
import reactHooks from "eslint-plugin-react-hooks";
import yml from "eslint-plugin-yml";
import tseslint from "typescript-eslint";
import globals from "globals";

const SCRIPTS = ["**/*.{js,cjs,mjs,ts,tsx,mts,cts}"];

export default defineConfig(
  globalIgnores([
    "**/dist",
    "**/node_modules",
    "**/data",
    "**/coverage",
    "**/.next",
    "**/out",
    "**/.tamagui",
    "**/next-env.d.ts",
    "apps/web/public",
    // Same exclusions as .prettierignore: generated or machine-written files.
    "package-lock.json",
    "packages/core/README.md",
    ".claude",
  ]),
  {
    files: SCRIPTS,
    extends: [
      js.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
    ],
  },
  {
    files: SCRIPTS,
    languageOptions: {
      globals: { ...globals.node },
      parserOptions: {
        projectService: { allowDefaultProject: ["apps/web/vitest.config.ts", "packages/ui/tsup.config.ts"] },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    linterOptions: { reportUnusedDisableDirectives: "error" },
    rules: {
      "max-lines": ["error", { max: 1000 }],
      eqeqeq: ["error", "always", { null: "ignore" }],
      "no-var": "error",
      "prefer-const": "error",
      "no-console": "off",
      "@typescript-eslint/no-non-null-assertion": "off",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
      "@typescript-eslint/consistent-type-imports": "error",
      // Shorthand arrows that return a void call (`() => setX(1)`) are idiomatic in event handlers.
      "@typescript-eslint/no-confusing-void-expression": ["error", { ignoreArrowShorthand: true }],
      // No-op default callbacks (`() => {}`) are intentional stubs for optional handlers.
      "@typescript-eslint/no-empty-function": "off",
      // `||` on strings is the idiom for "empty string falls back"; `??` would keep the empty string.
      "@typescript-eslint/prefer-nullish-coalescing": ["error", { ignorePrimitives: { string: true } }],
      // Numbers and booleans in template literals are safe and used everywhere (dates, counts, ports).
      "@typescript-eslint/restrict-template-expressions": [
        "error",
        { allowNumber: true, allowBoolean: true },
      ],
    },
  },
  {
    // Tests read JSON data files and mock callbacks; `any` from JSON.parse and no-op stubs are expected there.
    files: ["**/*.test.{ts,tsx}", "**/test/**/*.ts"],
    rules: {
      "@typescript-eslint/no-empty-function": "off",
      // Defensive `?.` and `??` on fixtures keeps tests readable and fails softly when a fixture changes.
      "@typescript-eslint/no-unnecessary-condition": "off",
      "@typescript-eslint/require-await": "off",
      "@typescript-eslint/restrict-plus-operands": "off",
      "@typescript-eslint/restrict-template-expressions": "off",
      "@typescript-eslint/no-base-to-string": "off",
      "@typescript-eslint/no-unused-expressions": "off",
      "@typescript-eslint/no-confusing-void-expression": "off",
      "@typescript-eslint/no-unsafe-assignment": "off",
      "@typescript-eslint/no-unsafe-call": "off",
      "@typescript-eslint/no-unsafe-member-access": "off",
      "@typescript-eslint/no-unsafe-return": "off",
      "@typescript-eslint/no-unsafe-argument": "off",
    },
  },
  {
    files: ["**/*.{js,cjs,mjs}"],
    extends: [tseslint.configs.disableTypeChecked],
  },
  {
    files: ["**/*.cjs"],
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
  {
    files: ["apps/web/**/*.{ts,tsx}", "packages/ui/**/*.{ts,tsx}"],
    extends: [reactHooks.configs.flat.recommended],
    languageOptions: { globals: { ...globals.browser } },
    rules: {
      // The site is statically exported: browser-only state (localStorage, URL, matchMedia) can only be read in an
      // effect after hydration, so setting state there is deliberate, not a cascading-render mistake.
      "react-hooks/set-state-in-effect": "off",
    },
  },
  {
    files: ["**/*.json"],
    ignores: ["**/tsconfig*.json"],
    language: "json/json",
    extends: [json.configs.recommended],
  },
  {
    // tsconfig files allow comments and trailing commas.
    files: ["**/tsconfig*.json"],
    language: "json/jsonc",
    extends: [json.configs.recommended],
  },
  {
    files: ["**/*.md"],
    language: "markdown/gfm",
    extends: [markdown.configs.recommended],
  },
  {
    // Keep a Changelog headings are written as `## [0.14.0]`, which the linter reads as a reference without a definition.
    files: ["**/CHANGELOG.md"],
    rules: { "markdown/no-missing-label-refs": "off" },
  },
  {
    files: ["**/*.css"],
    language: "css/css",
    extends: [css.configs.recommended],
    rules: {
      // The theme variables are defined at runtime by Tamagui, and `max(..., env(...))` is valid but not understood.
      "css/no-invalid-properties": "off",
    },
  },
  {
    files: ["**/*.{yml,yaml}"],
    extends: [yml.configs["flat/recommended"]],
    // Workflow triggers such as `workflow_dispatch:` are written with an empty value on purpose.
    rules: { "yml/no-empty-mapping-value": "off" },
  },
  // Last: turns off rules that fight Prettier and reports formatting differences as lint errors, in every file type.
  prettier,
  // eslint-config-prettier switches `curly` off; the "all" form is compatible with Prettier.
  { files: SCRIPTS, rules: { curly: ["error", "all"] } },
);
