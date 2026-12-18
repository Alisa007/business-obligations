import naicsData from "../data/naics.json";
import { industryFromNaics } from "./naics";

const CODES = naicsData as unknown as [string, string][];

export interface NaicsCode {
  /** 2022 NAICS code or selectable industry prefix. */
  code: string;
  title: string;
}

/** Every six-digit 2022 NAICS code (US Census Bureau, public domain). */
export const NAICS_CODES: readonly NaicsCode[] = CODES.map(([code, title]) => ({ code, title }));

// The hierarchy is inferred from the official six-digit catalog. Never assign a leaf's title to a broader code.
// Verified headings from the 2022 Census NAICS Manual, sector 72. Other valid prefixes use their code as a label
// until the complete set of hierarchy headings is bundled.
const PREFIX_TITLES: Readonly<Record<string, string>> = {
  "72": "Accommodation and Food Services",
  "722": "Food Services and Drinking Places",
  "7225": "Restaurants and Other Eating Places",
  "72251": "Restaurants and Other Eating Places",
};

const TITLES = new Map(NAICS_CODES.map(({ code, title }) => [code, title]));
for (const { code } of NAICS_CODES) {
  for (let length = 2; length < 6; length++) {
    const prefix = code.slice(0, length);
    TITLES.set(prefix, PREFIX_TITLES[prefix] ?? `NAICS ${prefix}`);
  }
}

/** A title or neutral label for a real 2–6 digit code/prefix; undefined for an unknown or incomplete code. */
export function naicsTitle(code: string): string | undefined {
  return TITLES.get(code);
}

/**
 * Codes matching what the user typed: digits match a code prefix, words must all appear in the title.
 * Codes the engine has rules for (see `industryFromNaics`) come first.
 */
export function searchNaics(query: string, limit = 8): NaicsCode[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return [];
  }
  const digits = /^\d+$/.test(q);
  const words = q.split(/\s+/);
  const found = NAICS_CODES.filter((c) =>
    digits ? c.code.startsWith(q) : words.every((w) => c.title.toLowerCase().includes(w)),
  );
  const known = (c: NaicsCode) => (industryFromNaics(c.code) ? 0 : 1);
  const leaves = found.sort((a, b) => known(a) - known(b));
  if (!digits || q.length === 6) {
    return leaves.slice(0, limit);
  }

  const exact = naicsTitle(q);
  const prefix = exact ? [{ code: q, title: exact }] : [];
  const children = [...TITLES.entries()]
    .filter(([code]) => code.length === q.length + 1 && code.length < 6 && code.startsWith(q))
    .map(([code, title]) => ({ code, title }))
    .sort((a, b) => a.code.localeCompare(b.code));
  // Leave room for detailed matches as well as the immediate hierarchy when narrowing a valid prefix.
  const childLimit = Math.max(0, limit - prefix.length - (q.length > 1 ? 1 : 0));
  return [...prefix, ...children.slice(0, childLimit), ...leaves].slice(0, limit);
}

export { industryFromNaics };
export type { NaicsMatch } from "./naics";
