import fs from "node:fs";
import path from "node:path";
import type { MessageFile } from "../../src/locales/messages";

/** Every `messages/*.json` file of a locale, read from disk. */
export function loadMessages(locale: string): { name: string; messages: MessageFile }[] {
  const dir = path.join(import.meta.dirname, "..", "..", "src", "locales", locale, "messages");
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((name) => ({
      name,
      messages: JSON.parse(fs.readFileSync(path.join(dir, name), "utf8")) as MessageFile,
    }));
}
