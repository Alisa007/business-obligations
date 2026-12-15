import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { stringsOf } from "../src/locales/messages";
import texts from "../data/texts.json";
import { fingerprint, loadMessages } from "./helpers/messages";

describe("message files", () => {
  const topics = loadMessages("es");
  const all = topics.flatMap((t) => Object.entries(t.english).map(([id, en]) => ({ ...t, id, en })));

  it("have the same ids in the English file and the Spanish file of every topic", () => {
    const problems = topics.flatMap(({ name, english, translations }) => [
      ...Object.keys(english)
        .filter((id) => !(id in translations))
        .map((id) => `${name}: "${id}" has no Spanish`),
      ...Object.keys(translations)
        .filter((id) => !(id in english))
        .map((id) => `${name}: "${id}" has Spanish but no English`),
    ]);
    expect(problems).toEqual([]);
  });

  it("hold a text for every message", () => {
    const bad = all
      .filter(({ id, en, translations }) => !en.trim() || !translations[id]?.text.trim())
      .map(({ name, id }) => `${name}: ${id}`);
    expect(bad).toEqual([]);
  });

  it("use each id and each English text once, so a translation has one place to live", () => {
    const ids = new Map<string, string>();
    const english = new Map<string, string>();
    const problems: string[] = [];
    for (const { name, id, en } of all) {
      const other = ids.get(id);
      if (other) {
        problems.push(`id "${id}" is in ${other} and ${name}`);
      }
      ids.set(id, name);
      const same = english.get(en);
      if (same) {
        problems.push(`"${en.slice(0, 70)}" is written in ${same} and ${name} (id "${id}")`);
      }
      english.set(en, `${name}:${id}`);
    }
    expect(problems).toEqual([]);
  });

  it("are not out of date: each translation was written for the English that is there now", () => {
    const stale = all
      .filter(({ id, en, translations }) => translations[id] && translations[id].of !== fingerprint(en))
      .map(
        ({ name, id, en, translations }) =>
          `${name}: ${id}\n    en: ${en}\n    es: ${translations[id]!.text}\n    (review the translation, then: npm run i18n:stamp -- es ${id})`,
      );
    expect(stale, "the English was reworded after it was translated").toEqual([]);
  });

  it("carry a shared data text under its own id, so a reworded one is found", () => {
    const english = new Map(all.map((m) => [m.id, m.en]));
    const reworded = Object.entries(texts as Record<string, string>)
      .filter(([id, en]) => english.has(id) && english.get(id) !== en)
      .map(
        ([id, en]) =>
          `${id}: data/texts.json now says "${en.slice(0, 80)}" but the message says "${english.get(id)!.slice(0, 80)}"; update en/messages and review the translation`,
      );
    expect(reworded).toEqual([]);
  });

  it("turn message files into exact-text translations", () => {
    const english = { greeting: "Hello", bye: "Bye" };
    const es = { greeting: { text: "Hola", of: "x" } };
    expect(stringsOf([english, es])).toEqual({ Hello: "Hola" });
    // The built bundles hold the texts in the English file's id order.
    expect(
      stringsOf([
        ["Hello", "Bye"],
        ["Hola", null],
      ]),
    ).toEqual({ Hello: "Hola" });
  });

  it("only hold JSON files", () => {
    const dir = path.join(import.meta.dirname, "..", "src", "locales", "es", "messages");
    expect(fs.readdirSync(dir).filter((f) => !f.endsWith(".json"))).toEqual([]);
  });
});
