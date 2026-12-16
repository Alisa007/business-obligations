import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const read = (file: string) => fs.readFileSync(path.join(import.meta.dirname, "..", "data", file), "utf8");

describe("source links", () => {
  it("does not cite the Fulton County, Illinois health department for Fulton County, Ohio", () => {
    expect(read("sources/OH.json")).not.toContain("fultoncountyhealth.com/");
  });

  it("sends unemployment insurance registration to a registration page, not a poster page", () => {
    for (const state of ["CO", "GA", "IA", "MN", "ND", "NE", "WA"]) {
      const { links } = JSON.parse(read(`states/${state}.json`)) as { links: { uiRegistration: string } };
      const sources = JSON.parse(read(`state-sources/${state}.json`)) as Record<string, string>;
      expect(sources[links.uiRegistration], state).not.toMatch(/poster/i);
    }
  });
});
