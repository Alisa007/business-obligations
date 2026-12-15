import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const locales = path.join(import.meta.dirname, "..", "src", "locales");

const sourceFiles = (dir: string): string[] =>
  fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((e) =>
      e.isDirectory()
        ? sourceFiles(path.join(dir, e.name))
        : e.name.endsWith(".ts")
          ? [path.join(dir, e.name)]
          : [],
    );

describe("locale folders", () => {
  // A locale is meant to become its own package that depends only on core's public API (`Catalog`, `stringsOf`), so
  // its files may import nothing else from core, except the English message files it is paired with.
  it("import nothing from core except the Catalog type and stringsOf", () => {
    const allowed = [/\/i18n$/, /\/messages$/, /^\.\.\/en\/messages\//];
    const bad: string[] = [];
    for (const dir of fs
      .readdirSync(locales, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => path.join(locales, e.name))) {
      for (const file of sourceFiles(dir)) {
        for (const m of fs.readFileSync(file, "utf8").matchAll(/from "((?:\.\.\/)+[^"]*)"/g)) {
          if (!allowed.some((re) => re.test(m[1]!))) {
            bad.push(`${path.relative(locales, file)} imports ${m[1]}`);
          }
        }
      }
    }
    expect(bad).toEqual([]);
  });
});
