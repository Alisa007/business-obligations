import sources from "../../data/sources.json";

/** Key of an official source in `data/sources.json`. */
export type SourceKey = keyof typeof sources;

/** The URL of an official source. Rules name sources by key; the URLs themselves live in `data/sources.json`. */
export function source(key: SourceKey): string {
  return sources[key];
}
