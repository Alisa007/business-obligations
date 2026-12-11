import { describe, expect, it } from "vitest";
import { STATE_CODES, evaluate, localizeText } from "../src";
import { es } from "../src/locales/es";

describe("Spanish penalty notes", () => {
  it("translates the state and federal penalties of a plain LLC in every state", { timeout: 60_000 }, () => {
    const untranslated = new Set<string>();
    for (const state of STATE_CODES) {
      const { items } = evaluate({
        state,
        entityType: "llc",
        zip: "10001",
        city: "X",
        county: "Y",
      });
      const withFigure = (level: string) =>
        items.filter(
          (item) =>
            item.jurisdiction === level &&
            ["flat", "percent", "range"].includes(item.penalty?.basis ?? "") &&
            item.penalty?.note,
        );
      // The first three, state before federal: what a summary of late penalties shows.
      for (const item of [...withFigure("state"), ...withFigure("federal")].slice(0, 3)) {
        const note = item.penalty!.note!;
        if (localizeText(note, es) === note) {
          untranslated.add(`${state}: ${note}`);
        }
      }
    }
    expect([...untranslated]).toEqual([]);
  });
});
