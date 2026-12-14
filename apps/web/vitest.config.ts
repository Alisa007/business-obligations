import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Resolve the workspace packages to their source so the tests do not depend on a prior build.
const source = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "business-obligations-ui": source("../../packages/ui/src/index.ts"),
      "business-obligations": source("../../packages/core/src/index.ts"),
    },
  },
  test: { include: ["src/**/*.test.ts"] },
});
