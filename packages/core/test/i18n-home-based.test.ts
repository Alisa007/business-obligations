import { describe, expect, it } from "vitest";
import { evaluate } from "../src";
import { localizeText } from "../src/i18n";
import { es } from "../src/locales/es";

describe("a home-based business in Spanish", () => {
  it("gets the home occupation permit and its fee note in Spanish", () => {
    const { items } = evaluate({
      entityType: "llc",
      state: "AK",
      county: "Anchorage",
      city: "Anchorage",
      homeBased: true,
      isFormed: true,
    });
    const permit = items.find((item) => item.ruleId === "local.home-occupation")!;
    for (const text of [permit.title, permit.description, permit.cost?.note ?? ""]) {
      expect(localizeText(text, es)).not.toBe(text);
    }
  });
});
