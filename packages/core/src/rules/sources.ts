import sources from "../../data/sources.json";
import type { Provenance } from "../types";

/** Key of an official source in `data/sources.json`. */
export type SourceKey = keyof typeof sources;

/** The URL of an official source. Rules name sources by key; the URLs themselves live in `data/sources.json`. */
export function source(key: SourceKey): string {
  return sources[key];
}

/** A provenance record for an item checked against official pages on `checkedOn`; its `url` list is cited too. */
export function checked(checkedOn: string, ...keys: SourceKey[]): Provenance {
  return { confidence: "checked", checkedOn, sources: keys.map(source) };
}
