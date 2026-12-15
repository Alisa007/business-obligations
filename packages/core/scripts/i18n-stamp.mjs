// Records that a translation was reviewed against the English it now has.
//   node scripts/i18n-stamp.mjs <locale> <id> [<id>...]     stamp those messages
//   node scripts/i18n-stamp.mjs <locale> --all               stamp every message (only after reviewing them all)
// A translation stores `of`, a hash of the English it was written for; when the English is reworded the hash no longer
// matches and the tests report the message until it is stamped again.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src", "locales");
const [locale, ...ids] = process.argv.slice(2);
if (!locale || ids.length === 0) {
  console.error("usage: node scripts/i18n-stamp.mjs <locale> <id>... | --all");
  process.exit(2);
}
const all = ids.includes("--all");
const hash = (text) => crypto.createHash("sha1").update(text).digest("hex").slice(0, 8);
const remaining = new Set(ids);
let stamped = 0;
for (const file of fs.readdirSync(path.join(root, locale, "messages")).filter((f) => f.endsWith(".json"))) {
  const target = path.join(root, locale, "messages", file);
  const english = JSON.parse(fs.readFileSync(path.join(root, "en", "messages", file), "utf8"));
  const translations = JSON.parse(fs.readFileSync(target, "utf8"));
  let changed = false;
  for (const id of Object.keys(translations)) {
    if ((all || remaining.has(id)) && id in english && translations[id].of !== hash(english[id])) {
      translations[id].of = hash(english[id]);
      changed = true;
      stamped++;
    }
    remaining.delete(id);
  }
  if (changed) {
    fs.writeFileSync(target, `${JSON.stringify(translations, null, 2)}\n`);
  }
}
if (remaining.size && !all) {
  console.error(`no such message: ${[...remaining].join(", ")}`);
  process.exit(1);
}
console.log(`stamped ${stamped}`);
