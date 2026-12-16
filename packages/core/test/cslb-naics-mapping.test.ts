import { describe, expect, it } from "vitest";
import { evaluate } from "../src";

const titles = (naics: string) =>
  evaluate(
    { state: "CA", county: "Fresno", city: "Fresno", naics, entityType: "llc" },
    { asOf: "2027-01-04" },
  ).items.map((item) => item.title);

describe("CSLB classifications by trade code", () => {
  it.each([
    ["561622", "C-28"],
    ["238170", "D-41"],
    ["238320", "D-29"],
    ["238390", "D-52"],
    ["238910", "D-56"],
    ["561730", "D-59"],
  ])("shows a %s business the %s classification", (naics, code) => {
    expect(titles(naics).some((title) => title.includes(code))).toBe(true);
  });
});
