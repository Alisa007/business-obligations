// Expands the templated items of data/{cities,counties} for the scripts that read the stored JSON directly.
// The loader (src/data/stored.ts) does the same for the library.
import { readFileSync } from "node:fs";

const templates = JSON.parse(readFileSync(new URL("../data/templates.json", import.meta.url), "utf8"));

const named = (v, place) =>
  typeof v === "string"
    ? v.replaceAll("{place}", place)
    : Array.isArray(v)
      ? v.map((x) => named(x, place))
      : v && typeof v === "object"
        ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, named(x, place)]))
        : v;

/** The stored item a templated one stands for (an item that is not templated is returned as it is). */
export function expandItem(item, placeName) {
  if (!("template" in item)) {
    return item;
  }
  const { template, ...own } = item;
  if (!templates[template]) {
    throw new Error(`Unknown template "${template}" (add it to data/templates.json)`);
  }
  return { ...named(templates[template], placeName), ...own };
}

/** A stored place with its templated items expanded. */
export const expandPlace = (place) => ({
  ...place,
  ...(place.items ? { items: place.items.map((it) => expandItem(it, place.name)) } : {}),
});
