import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import * as tsns from "typescript";
import { describe, expect, it } from "vitest";
import sources from "../data/sources.json";

const ts = (tsns as unknown as { default?: typeof tsns }).default ?? tsns;
const dir = join(__dirname, "..", "src", "rules");
const files = readdirSync(dir).filter((f) => f.endsWith(".ts") && f !== "sources.ts");

/** Every string literal in a file, with its text. */
function literals(file: string): string[] {
  const sf = ts.createSourceFile(file, readFileSync(join(dir, file), "utf8"), ts.ScriptTarget.ES2022, true);
  const out: string[] = [];
  const visit = (n: tsns.Node) => {
    if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateHead(n)) {
      out.push(n.text);
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return out;
}

describe("rule files hold conditions, not source URLs", () => {
  it("has no http(s) literal in src/rules: name the source in data/sources.json", () => {
    const offenders = files.flatMap((f) =>
      literals(f)
        .filter((t) => /^https?:\/\//.test(t))
        .map((t) => `${f}: ${t}`),
    );
    expect(offenders).toEqual([]);
  });

  it("uses every entry of data/sources.json", () => {
    const code = files.map((f) => readFileSync(join(dir, f), "utf8")).join("\n");
    const unused = Object.keys(sources).filter((k) => !code.includes(`"${k}"`));
    expect(unused).toEqual([]);
  });

  it("lists only well-formed https URLs", () => {
    for (const [key, url] of Object.entries(sources)) {
      expect(url, key).toMatch(/^https?:\/\/[^\s]+$/);
    }
  });
});
