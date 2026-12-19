// Decode the entities used by the Census shared-string table. Replacements are never rescanned.
const ENTITIES = new Map([
  ["&amp;", "&"],
  ["&lt;", "<"],
  ["&gt;", ">"],
  ["&quot;", '"'],
  ["&apos;", "'"],
  ["&#39;", "'"],
]);

/** Extracts the text of an XLSX shared-string entry, including rich-text runs. */
export function sharedStringText(xml) {
  let result = "";
  let inTag = false;
  let quote = "";
  for (let i = 0; i < xml.length; i++) {
    const ch = xml[i];
    if (inTag) {
      // A greater-than character in a quoted attribute does not end the tag.
      if (quote) {
        if (ch === quote) {
          quote = "";
        }
      } else if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === ">") {
        inTag = false;
      }
    } else if (ch === "<") {
      inTag = true;
    } else if (ch === "&") {
      // All supported entities are at most six characters. Bound lookahead even on malformed input.
      const candidate = xml.slice(i, i + 6);
      const end = candidate.indexOf(";");
      const entity = candidate.slice(0, end + 1);
      const decoded = ENTITIES.get(entity);
      if (decoded !== undefined) {
        result += decoded;
        i += entity.length - 1;
      } else {
        result += ch;
      }
    } else {
      result += ch;
    }
  }
  return result.trim();
}
