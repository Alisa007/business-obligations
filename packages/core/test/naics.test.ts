import { describe, expect, it } from "vitest";
import { industryFromNaics } from "../src";
import { NAICS_CODES, naicsTitle, searchNaics } from "../src/naics-entry";

describe("NAICS code list", () => {
  it("has the 1,012 six-digit 2022 codes, each once", () => {
    expect(NAICS_CODES).toHaveLength(1012);
    expect(new Set(NAICS_CODES.map((c) => c.code)).size).toBe(1012);
    for (const c of NAICS_CODES) {
      expect(c.code).toMatch(/^\d{6}$/);
      expect(c.title.length, c.code).toBeGreaterThan(3);
    }
  });

  it("looks up titles", () => {
    expect(naicsTitle("722511")).toBe("Full-Service Restaurants");
    expect(naicsTitle("000000")).toBeUndefined();
  });

  it("allows real sector, subsector and group prefixes without choosing a narrower code", () => {
    expect(naicsTitle("72")).toBe("Accommodation and Food Services");
    expect(naicsTitle("722")).toBe("Food Services and Drinking Places");
    expect(naicsTitle("7225")).toBe("Restaurants and Other Eating Places");
    expect(naicsTitle("72251")).toBe("Restaurants and Other Eating Places");
    expect(naicsTitle("541")).toBeDefined();
    expect(naicsTitle("7")).toBeUndefined();
    expect(naicsTitle("00")).toBeUndefined();
    expect(searchNaics("72")[0]?.code).toBe("72");
    expect(searchNaics("722")[0]?.code).toBe("722");
    expect(searchNaics("7225")[0]?.code).toBe("7225");
    expect(searchNaics("72251")[0]?.code).toBe("72251");
    expect(searchNaics("7").every(({ code }) => code.length >= 2)).toBe(true);
    expect(searchNaics("00")).toEqual([]);
  });

  it("searches by code prefix and by words", () => {
    expect(searchNaics("7225").map((c) => c.code)).toContain("722511");
    expect(searchNaics("restaurant").map((c) => c.code)).toContain("722511");
    expect(searchNaics("beer wine").map((c) => c.code)).toContain("445320");
    expect(searchNaics("  ")).toEqual([]);
    expect(searchNaics("zzzzzz")).toEqual([]);
  });

  it("lists codes the engine has rules for first", () => {
    const flags = searchNaics("services", 100).map((c) => (industryFromNaics(c.code) ? 0 : 1));
    expect(flags).toContain(0);
    expect(flags).toContain(1);
    expect(flags).toEqual([...flags].sort());
  });
});
