import path from "node:path";
import fs from "node:fs";
import { describe, expect, it } from "vitest";
// @ts-expect-error a plain script
import { collectDataUrls } from "../scripts/check-urls.mjs";

describe("the source link check", () => {
  it("covers the addresses in the source registries, where most of them are kept", () => {
    const root = path.join(import.meta.dirname, "..", "data");
    const urls = collectDataUrls(root) as Map<string, string[]>;
    const registry = JSON.parse(fs.readFileSync(path.join(root, "sources", "CA.json"), "utf8")) as Record<
      string,
      string
    >;
    expect(Object.values(registry).filter((url) => !urls.has(url))).toEqual([]);
  });
});
