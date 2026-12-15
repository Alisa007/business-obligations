import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { Translation } from "../../src/locales/messages";

export interface MessageTopic {
  name: string;
  english: Record<string, string>;
  translations: Record<string, Translation>;
}

const locales = path.join(import.meta.dirname, "..", "..", "src", "locales");
const read = (...parts: string[]): unknown =>
  JSON.parse(fs.readFileSync(path.join(locales, ...parts), "utf8"));

/** The fingerprint a translation records of the English it was written for. */
export const fingerprint = (english: string) =>
  crypto.createHash("sha1").update(english).digest("hex").slice(0, 8);

/** Every topic of a locale's messages, each with the English file and the locale's file, read from disk. */
export function loadMessages(locale: string): MessageTopic[] {
  return fs
    .readdirSync(path.join(locales, locale, "messages"))
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((name) => ({
      name,
      english: read("en", "messages", name) as Record<string, string>,
      translations: read(locale, "messages", name) as Record<string, Translation>,
    }));
}
