import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { stringsOf, type MessageFile } from "../src/locales/messages";
import texts from "../data/texts.json";
import { loadMessages } from "./helpers/messages";

describe("message files", () => {
  const files = loadMessages("es");

  it("hold the English text and the Spanish of every message", () => {
    expect(files.length).toBeGreaterThan(0);
    const bad = files.flatMap(({ name, messages }) =>
      Object.entries(messages)
        .filter(
          ([, m]) => typeof m.en !== "string" || !m.en.trim() || typeof m.es !== "string" || !m.es.trim(),
        )
        .map(([id]) => `${name}: ${id}`),
    );
    expect(bad).toEqual([]);
  });

  it("use each id and each English text once, so a translation has one place to live", () => {
    const ids = new Map<string, string>();
    const english = new Map<string, string>();
    const problems: string[] = [];
    for (const { name, messages } of files) {
      for (const [id, { en }] of Object.entries(messages)) {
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
    }
    expect(problems).toEqual([]);
  });

  it("translate a shared data text under its own id, and flag one that was reworded", () => {
    const messages = new Map(files.flatMap(({ messages }) => Object.entries(messages)));
    const reworded = Object.entries(texts as Record<string, string>)
      .filter(([id, en]) => messages.has(id) && messages.get(id)!.en !== en)
      .map(
        ([id, en]) =>
          `${id}: data/texts.json now says "${en.slice(0, 80)}" but the message says "${messages.get(id)!.en.slice(0, 80)}"; update en and es together`,
      );
    expect(reworded).toEqual([]);
  });

  it("turns messages into exact-text translations", () => {
    const file: MessageFile = {
      greeting: { en: "Hello", es: "Hola", fr: "Bonjour" },
      bye: { en: "Bye", es: "Adiós" },
    };
    expect(stringsOf("es", file)).toEqual({ Hello: "Hola", Bye: "Adiós" });
    expect(stringsOf("fr", file)).toEqual({ Hello: "Bonjour" });
  });

  it("only name files that exist in the locale folder", () => {
    const dir = path.join(import.meta.dirname, "..", "src", "locales", "es", "messages");
    expect(fs.readdirSync(dir).filter((f) => !f.endsWith(".json"))).toEqual([]);
  });
});
