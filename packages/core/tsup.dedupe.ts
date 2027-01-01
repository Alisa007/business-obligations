import { readdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { gzipSync } from "node:zlib";
import type { Plugin } from "esbuild";
import { MARK, TABLE_INDEX_RADIX } from "./src/data/hydrate";

/** Include recurring references as short as four characters; keep the occurrence floor to limit shared-table growth. */
export const MIN_LENGTH = 4;
/**
 * Strings that occur fewer times than this stay where they are. gzip already squeezes repeats within one file, so a
 * table entry only pays off for strings that recur across many places, and a small table keeps the files for a single
 * state small (each one imports the table).
 */
export const MIN_COUNT = 4;
/** Estimate the incremental reference cost after excluding the quotes already present on the string. */
const REFERENCE_COST = 3;

const stringifyForInlineJs = (value: unknown): string =>
  JSON.stringify(value).replace(/[<>/\u2028\u2029]/g, (char) => {
    switch (char) {
      case "<":
        return "\\u003C";
      case ">":
        return "\\u003E";
      case "/":
        return "\\u002F";
      case "\u2028":
        return "\\u2028";
      case "\u2029":
        return "\\u2029";
      default:
        return char;
    }
  });

const visit = (node: unknown, onString: (s: string) => void): void => {
  if (typeof node === "string") {
    onString(node);
  } else if (Array.isArray(node)) {
    for (const n of node) {
      visit(n, onString);
    }
  } else if (node && typeof node === "object") {
    for (const n of Object.values(node)) {
      visit(n, onString);
    }
  }
};

/** JSON for embedding in generated code: also escapes characters that could end a script or a line. */
const js = (value: unknown): string =>
  JSON.stringify(value).replace(
    /[<>\u2028\u2029]/g,
    (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`,
  );

/** Select profitable shared strings; preserve the shortest codes for frequent values. */
export function buildTable(docs: unknown[]): string[] {
  const counts = new Map<string, number>();
  for (const doc of docs) {
    visit(doc, (s) => {
      if (s.length >= MIN_LENGTH) {
        counts.set(s, (counts.get(s) ?? 0) + 1);
      }
      if (s.startsWith(MARK)) {
        throw new Error(
          `Data contains a string that starts with ${JSON.stringify(MARK)}: ${JSON.stringify(s)}`,
        );
      }
    });
  }
  const ranked = [...counts]
    .filter(([s, n]) => n >= MIN_COUNT && s.length * (n - 1) > REFERENCE_COST * n)
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
    .map(([s]) => s);
  // Keep each value's code width while giving the gzip table neighboring common prefixes.
  const table = ranked.slice(0, TABLE_INDEX_RADIX);
  for (
    let start = TABLE_INDEX_RADIX, end = start ** 2;
    start < ranked.length;
    start = end, end *= TABLE_INDEX_RADIX
  ) {
    table.push(...ranked.slice(start, end).sort());
  }
  return table;
}

/** Base-36 indices keep most references short. A copy of `node` with every string in the table replaced by its marked index. */
export function encode<T>(node: T, table: readonly string[]): T {
  const index = new Map(table.map((s, i) => [s, i]));
  const walk = (n: unknown): unknown => {
    if (typeof n === "string") {
      const i = index.get(n);
      return i === undefined ? n : MARK + i.toString(TABLE_INDEX_RADIX);
    }
    if (Array.isArray(n)) {
      return n.map(walk);
    }
    if (n && typeof n === "object") {
      return Object.fromEntries(Object.entries(n).map(([k, v]) => [k, walk(v)]));
    }
    return n;
  };
  return walk(node) as T;
}

const TABLE_MODULE = "business-obligations:local-strings";

/** Group similar registry values for gzip. Lookups stay keyed by ID, so item and source array order is unchanged. */
export function orderStringRegistry(values: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(values).sort(([ka, a], [kb, b]) =>
      a < b ? -1 : a > b ? 1 : ka < kb ? -1 : ka > kb ? 1 : 0,
    ),
  );
}

/**
 * In a large local JSON document, replace its most repeated keys with short tokens
 * before embedding the JSON string. Expand the keys before parsing so the original
 * objects, order, and values are restored without a second object traversal.
 */
export function compactJsonKeys(doc: unknown, dense: string): string {
  const marker = /"\$([0-9a-z]+)":/g;
  const counts = new Map<string, number>();
  const walk = (value: unknown, key: (name: string) => string): unknown => {
    if (Array.isArray(value)) {
      return value.map((entry) => walk(entry, key));
    }
    if (value && typeof value === "object") {
      return Object.fromEntries(Object.entries(value).map(([name, item]) => [key(name), walk(item, key)]));
    }
    return value;
  };
  walk(doc, (name) => {
    counts.set(name, (counts.get(name) ?? 0) + 1);
    return name;
  });
  // All alias-like keys in the input, including those in nested objects, are reserved.
  if ([...counts.keys()].some((name) => /^\$[0-9a-z]+$/.test(name))) {
    return js(dense);
  }
  const keys = [...counts]
    .filter(([name, count]) => name.length >= 3 && count >= 8)
    .sort(([a, x], [b, y]) => y - x || (a < b ? -1 : a > b ? 1 : 0))
    .slice(0, 50)
    .map(([key]) => key);
  if (keys.length === 0) {
    return js(dense);
  }
  const aliases = new Map(keys.map((key, i) => [key, `$${i.toString(36)}`]));
  const packed = JSON.stringify(walk(doc, (key) => aliases.get(key) ?? key));
  // This exact round trip also handles delimiter-like text inside JSON strings,
  // integer property ordering, and any future unusual keys conservatively.
  const keyStrings = keys.map((key) => `${JSON.stringify(key)}:`);
  const restored = packed.replace(marker, (_, index: string) => keyStrings[parseInt(index, 36)]!);
  return restored === dense
    ? `(k=>${js(packed)}.replace(${marker},(_,i)=>k[parseInt(i,36)]))(${js(keyStrings)})`
    : js(dense);
}

/**
 * The shared table removes repeated values across states. In a large shard, even unique long text is
 * cheaper when similar text is adjacent in the compressed stream, rather than scattered among fields.
 * Append a shard's own long strings to the existing table, reusing hydrate and keeping other states'
 * imports unchanged. Both orderings are deterministic; the caller measures gzip before choosing.
 */
export function* localStringPools(
  encoded: unknown,
  shared: readonly string[],
): Generator<{ data: unknown; strings: string[] }> {
  const values = new Set<string>();
  visit(encoded, (s) => {
    if (s.length >= 48 && !s.startsWith(MARK)) {
      values.add(s);
    }
  });
  if (values.size === 0) {
    return;
  }
  const sorted = [...values].sort();
  const byLength = [...sorted].sort((a, b) => Math.floor(a.length / 40) - Math.floor(b.length / 40));
  // Only keep one candidate object tree alive at a time.
  for (const strings of [sorted, byLength]) {
    yield { data: encode(encoded, [...shared, ...strings]), strings };
  }
}

/**
 * Bundles the local city, county, source and shared template/text data as `hydrate(JSON.parse("..."), table)`, where the table holds the long
 * strings that repeat across those files (fee sentences, filing notes, source links). Each string is then stored once
 * instead of once per place, which shrinks the bundles and the files a consumer downloads.
 */
export function compactLocalData(root: string): Plugin {
  const dirs = ["cities", "counties", "sources"].map((d) => path.join(root, "data", d));
  const files = [
    ...dirs.flatMap((d) => readdirSync(d).map((f) => path.join(d, f))),
    ...["templates.json", "texts.json"].map((f) => path.join(root, "data", f)),
  ];
  let table: Promise<string[]> | undefined;
  const load = (): Promise<string[]> =>
    (table ??= Promise.all(files.map(async (f) => JSON.parse(await readFile(f, "utf8")) as unknown)).then(
      buildTable,
    ));
  return {
    name: "compact-local-data",
    setup(build) {
      build.onResolve({ filter: new RegExp(`^${TABLE_MODULE}$`) }, () => ({
        path: TABLE_MODULE,
        namespace: "local-strings",
      }));
      build.onLoad({ filter: /.*/, namespace: "local-strings" }, async () => ({
        contents: `export default /* @__PURE__ */ ${packedMessages(await load())};`,
        loader: "js",
      }));
      // Dense JSON avoids generated object-literal overhead without changing values or property order.
      build.onLoad(
        { filter: /[\\/]data[\\/](duties|employers|industries)[\\/][A-Z]{2}\.json$/ },
        async ({ path: file }) => {
          const data = JSON.parse(await readFile(file, "utf8")) as unknown;
          const dense = JSON.stringify(data);
          const plain = js(dense);
          // Use the same lossless key packing only for large standalone state tables and only when it reduces gzip.
          const packed = dense.length >= 120_000 ? compactJsonKeys(data, dense) : plain;
          const payload =
            packed !== plain && gzipSync(packed).length < gzipSync(plain).length ? packed : plain;
          // The packed key-expansion call must be inside the pure boundary, not an argument to it.
          const decode = payload === plain ? `JSON.parse(${plain})` : `(() => JSON.parse(${payload}))()`;
          return {
            contents: `export default /* @__PURE__ */ ${decode};`,
            loader: "js",
          };
        },
      );
      build.onLoad(
        { filter: /[\\/]data[\\/]((cities|counties|sources)[\\/][A-Z]{2}|templates|texts)\.json$/ },
        async ({ path: file }) => {
          const doc = JSON.parse(await readFile(file, "utf8")) as unknown;
          const sourceFile = path.basename(path.dirname(file)) === "sources";
          const registry =
            sourceFile || path.basename(file) === "texts.json"
              ? orderStringRegistry(doc as Record<string, string>)
              : undefined;
          const shared = await load();
          const data = encode(registry ?? doc, shared);
          const dense = JSON.stringify(data);
          const payload = js(dense);
          const hydrateImport = `import { hydrate } from ${js(path.join(root, "src/data/hydrate.ts"))};`;
          const original = [
            hydrateImport,
            `import table from ${js(TABLE_MODULE)};`,
            `export default /* @__PURE__ */ hydrate(JSON.parse(${payload}), table);`,
          ].join("\n");
          // Compare candidates as they are generated instead of retaining large copies of the whole shard.
          let best = original;
          let bestSize = gzipSync(best).length;
          const consider = (candidate: string): void => {
            const size = gzipSync(candidate).length;
            if (size < bestSize) {
              best = candidate;
              bestSize = size;
            }
          };
          // The extra decoder and replacement pass are only worth testing for sizable records.
          if (dense.length >= 300_000 && !registry) {
            consider(
              [
                hydrateImport,
                `import table from ${js(TABLE_MODULE)};`,
                `export default /* @__PURE__ */ hydrate(JSON.parse(${compactJsonKeys(data, dense)}), table);`,
              ].join("\n"),
            );
          }
          // A large shard also benefits from grouping its long, otherwise unshared strings.
          // Keep all decoding inside a pure call so date-only consumers can tree-shake the entire shard.
          if (dense.length >= 300_000 && !registry) {
            for (const pool of localStringPools(data, shared)) {
              const packed = JSON.stringify(pool.data);
              const plain = `JSON.parse(${js(JSON.stringify(pool.strings))})`;
              const payloads = [js(packed), compactJsonKeys(pool.data, packed)];
              for (const strings of [plain, packedMessages(pool.strings)]) {
                for (const payload of payloads) {
                  consider(
                    [
                      hydrateImport,
                      `import table from ${js(TABLE_MODULE)};`,
                      `export default /* @__PURE__ */ (()=>hydrate(JSON.parse(${payload}),table.concat(${strings})))();`,
                    ].join("\n"),
                  );
                }
              }
            }
          }
          if (sourceFile && registry) {
            consider(packedRegistry(registry));
            consider(plainRegistry(registry));
            consider(plainRegistry(doc as Record<string, string>));
          }
          return {
            contents: best,
            loader: "js",
          };
        },
      );
    },
  };
}

/** A small source map can be cheaper without any shared-table or prefix decoder dependency. */
export function plainRegistry(registry: Record<string, string>): string {
  return `export default /* @__PURE__ */ JSON.parse(${js(JSON.stringify(registry))});`;
}

/** Preserve source lookups while giving adjacent URLs a chance to share host and path prefixes. */
export function packedRegistry(registry: Record<string, string>): string {
  const keys = packedMessages(Object.keys(registry));
  const values = packedMessages(Object.values(registry));
  return `export default /* @__PURE__ */ ((k,v)=>Object.fromEntries(k.map((id,i)=>[id,v[i]])))(${keys},${values});`;
}

/** Keep similar translated texts near each other in both bundle arrays, retaining ID order for duplicate English. */
export function orderMessageIds(
  english: Readonly<Record<string, string>>,
  reference: Readonly<Record<string, { text: string }>>,
): string[] {
  const entries = Object.entries(english).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const groups = new Map<string, string>();
  for (const [id, text] of entries) {
    if (!groups.has(text)) {
      groups.set(text, reference[id]?.text ?? text);
    }
  }
  return entries
    .sort(([, left], [, right]) => {
      const a = groups.get(left)!;
      const b = groups.get(right)!;
      return a < b ? -1 : a > b ? 1 : 0;
    })
    .map(([id]) => id);
}

export function packedMessages(texts: readonly (string | null)[]): string {
  // Empty entries are skipped by stringsOf, like the nulls in the JSON path.
  const separators = texts.length < 25 ? ["~"] : ["~", "|", "¦", "⁂"];
  const separator = separators.find((c) => texts.every((text) => !text?.includes(c)));
  if (texts.length === 0 || separator === undefined) {
    return `JSON.parse(${js(JSON.stringify(texts))})`;
  }
  const plain = `${js(texts.join(separator))}.split(${js(separator)})`;
  if (texts.some((text) => text?.startsWith("^"))) {
    return plain;
  }
  // The catalog's sorted messages often share long starts. Encode the prefix length relative to the
  // preceding message. Keep plain strings for small or irregular catalogs where the decoder costs more.
  const prefixes = texts.map((text, i) => {
    const value = text ?? "";
    const prev = texts[i - 1] ?? "";
    let prefix = 0;
    while (prefix < value.length && value[prefix] === prev[prefix]) {
      prefix++;
    }
    return prefix;
  });
  let smallest = plain;
  let bytes = gzipSync(plain).length;
  for (const minimum of [4, 6, 8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48]) {
    const encoded = texts.map((text, i) => {
      const value = text ?? "";
      const prefix = prefixes[i]!;
      return prefix >= minimum ? `^${prefix.toString(36)}:${value.slice(prefix)}` : value;
    });
    const front = `(()=>{let p="";return ${js(encoded.join(separator))}.split(${js(separator)}).map(s=>{
      if(s[0]==="^"){const i=s.indexOf(":");s=p.slice(0,parseInt(s.slice(1,i),36))+s.slice(i+1);}
      return p=s;
    });})()`;
    const size = gzipSync(front).length;
    if (size < bytes) {
      smallest = front;
      bytes = size;
    }
    // Two base-36 digits cover common long prefixes and avoid a delimiter per reference.
    // Fall back to the variable-width encoding for longer strings.
    if (prefixes.every((prefix) => prefix < 1296)) {
      const fixed = texts.map((text, i) => {
        const value = text ?? "";
        const prefix = prefixes[i]!;
        return prefix >= minimum ? `^${prefix.toString(36).padStart(2, "0")}${value.slice(prefix)}` : value;
      });
      const fixedFront = `(()=>{let p="";return ${js(fixed.join(separator))}.split(${js(separator)}).map(s=>
        p=s[0]==="^"?p.slice(0,parseInt(s.slice(1,3),36))+s.slice(3):s);})()`;
      const fixedSize = gzipSync(fixedFront).length;
      if (fixedSize < bytes) {
        smallest = fixedFront;
        bytes = fixedSize;
      }
    }
  }
  // A second candidate encodes repeated endings as well as starts. Keep this limited to
  // long catalogs, where a slightly larger decoder pays for repeated procedural wording.
  if (texts.length >= 3000) {
    const suffixes = texts.map((text, i) => {
      const value = text ?? "";
      const prev = texts[i - 1] ?? "";
      const limit = Math.min(value.length, prev.length);
      let suffix = 0;
      while (suffix < limit && value[value.length - 1 - suffix] === prev[prev.length - 1 - suffix]) {
        suffix++;
      }
      return suffix;
    });
    for (const minimumPrefix of [6, 10, 16, 24]) {
      for (const minimumSuffix of [12, 18, 24, 36, 48]) {
        const paired = texts.map((text, i) => {
          const value = text ?? "";
          const prefix = prefixes[i]! >= minimumPrefix && prefixes[i]! < 1296 ? prefixes[i]! : 0;
          const maxSuffix = Math.min(value.length, texts[i - 1]?.length ?? 0) - prefix;
          const tail = Math.min(suffixes[i]!, maxSuffix);
          const suffix = tail >= minimumSuffix && tail < 1296 ? tail : 0;
          const middle = value.slice(prefix, value.length - suffix);
          const start = prefix ? `^${prefix.toString(36).padStart(2, "0")}` : "";
          const end = suffix ? `@${suffix.toString(36).padStart(2, "0")}` : middle.startsWith("@") ? "@" : "";
          return start + end + middle;
        });
        const packed = `(()=>{let p="";return ${js(paired.join(separator))}.split(${js(separator)}).map(s=>{
          let a=0,b=0;
          if(s[0]==="^"){a=parseInt(s.slice(1,3),36);s=s.slice(3);}
          if(s[0]==="@"){
            if(s[1]==="@")s=s.slice(1);
            else {b=parseInt(s.slice(1,3),36);s=s.slice(3);}
          }
          return p=p.slice(0,a)+s+(b?p.slice(-b):"");
        });})()`;
        const size = gzipSync(packed).length;
        if (size < bytes) {
          smallest = packed;
          bytes = size;
        }
      }
    }
  }
  // Use nearby, non-adjacent entries for longer endings that gzip can no longer reach.
  for (const minimum of texts.length >= 3000 ? [24, 36, 48, 64] : []) {
    const recent = new Map<string, number>();
    const digits = (n: number) => n.toString(36).padStart(2, "0");
    const encoded = texts.map((text, i) => {
      const value = text ?? "";
      const prefix = prefixes[i]! >= 8 && prefixes[i]! < 1296 ? prefixes[i]! : 0;
      const key = value.slice(-minimum);
      const previousIndex = value.length >= minimum ? recent.get(key) : undefined;
      if (value.length >= minimum) {
        recent.set(key, i);
      }
      const offset = previousIndex === undefined ? 0 : i - previousIndex;
      const prior = previousIndex === undefined ? "" : (texts[previousIndex] ?? "");
      const limit = Math.min(value.length - prefix, prior.length, 1295);
      let suffix = 0;
      if (offset > 0 && offset < 1296 && limit >= minimum) {
        suffix = minimum;
        while (suffix < limit && value.at(-suffix - 1) === prior.at(-suffix - 1)) {
          suffix++;
        }
      }
      const middle = value.slice(prefix, value.length - suffix);
      const front = prefix ? `^${digits(prefix)}` : "";
      const end = suffix ? `@${digits(offset)}${digits(suffix)}` : middle.startsWith("@") ? "@" : "";
      return front + end + middle;
    });
    const packed = `(()=>{let out=[];for(let s of ${js(encoded.join(separator))}.split(${js(separator)})){
      let a=0,b=0,d=0;
      if(s[0]==="^"){a=parseInt(s.slice(1,3),36);s=s.slice(3);}
      if(s[0]==="@"){
        if(s[1]==="@")s=s.slice(1);
        else {d=parseInt(s.slice(1,3),36);b=parseInt(s.slice(3,5),36);s=s.slice(5);}
      }
      out.push((a?out.at(-1).slice(0,a):"")+s+(b?out.at(-d).slice(-b):""));
    }return out;})()`;
    const size = gzipSync(packed).length;
    if (size < bytes) {
      smallest = packed;
      bytes = size;
    }
  }
  return smallest;
}

/** Reference recurring phrases across the gzip window; retain the original packing when it is smaller. */
export function packMessagePhrases(texts: readonly (string | null)[], original: string): string {
  const marker = "\u0001";
  if (texts.length < 800 || texts.length >= 4500 || texts.some((text) => text?.includes(marker))) {
    return original;
  }
  const counts = new Map<string, number>();
  for (const text of texts) {
    if (!text) {
      continue;
    }
    const words = [...text.matchAll(/[\p{L}\p{N}]+(?:[-’'][\p{L}\p{N}]+)*/gu)];
    for (const [start, first] of words.entries()) {
      for (let length = 2; length <= 6 && start + length <= words.length; length++) {
        const last = words[start + length - 1]!;
        const phrase = text.slice(first.index, last.index + last[0].length);
        if (phrase.length >= 12 && phrase.length <= 100) {
          counts.set(phrase, (counts.get(phrase) ?? 0) + 1);
        }
      }
    }
  }
  // Score repetitions before reserving a single ASCII digit per dictionary entry.
  const score = ([p, n]: [string, number]) => (p.length - 3) * n - p.length;
  const ranked = [...counts].filter(([, n]) => n >= 5).sort((a, b) => score(b) - score(a));
  const alphabet = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const encoded = texts.map((text) => text ?? "");
  const phrases: string[] = [];
  let best = original;
  let bytes = gzipSync(best).length;
  for (const [phrase] of ranked.slice(0, 1400)) {
    const pattern = new RegExp(phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g");
    if (encoded.reduce((n, text) => n + (text.match(pattern)?.length ?? 0), 0) < 6) {
      continue;
    }
    const token = marker + alphabet[phrases.length]!;
    for (let i = 0; i < encoded.length; i++) {
      encoded[i] = encoded[i]!.replace(pattern, () => token);
    }
    phrases.push(phrase);
    if ([6, 12, 18, 24, 30, 36, 42, 48, 54, 60, 62].includes(phrases.length)) {
      const compact = `(()=>{const d=${stringifyForInlineJs(phrases)},a=${js(alphabet)};return ${packedMessages(encoded)}.map(s=>s.replace(/\\x01([0-9A-Za-z])/g,(_,k)=>d[a.indexOf(k)]));})()`;
      const size = gzipSync(compact).length;
      if (size < bytes) {
        best = compact;
        bytes = size;
      }
      if (phrases.length === 62) {
        break;
      }
    }
  }
  return best;
}

/** Pair both bundles under a shared ordering, choosing a compact ordering for both compressed arrays. */
export function compactMessagePair(
  english: Readonly<Record<string, string>>,
  reference: Readonly<Record<string, { text: string }>>,
) {
  const pack = (ids: string[]) => {
    const en = packedMessages(ids.map((id) => english[id]!));
    const es = packedMessages(ids.map((id) => reference[id]?.text ?? null));
    // The Spanish entry loads both arrays, so minimize their combined gzip bytes.
    return { ids, en, es, size: gzipSync(en).length + gzipSync(es).length };
  };
  const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const folded = Object.fromEntries(
    Object.keys(english).map((id) => [id, { text: fold(reference[id]?.text ?? english[id]!) }]),
  );
  // A lead article can separate otherwise similar phrases in the compressed stream.
  const stemmed = Object.fromEntries(
    Object.entries(folded).map(([id, entry]) => [
      id,
      { text: entry.text.replace(/^(?:el|la|los|las|un|una|unos|unas|the|an|a)\s+/, "") },
    ]),
  );
  // Similar-length entries tend to put repeated labels and instructions closer
  // together. Numerical amounts are not useful sort keys for those clusters.
  const byLength = (width: number) =>
    Object.fromEntries(
      Object.keys(english).map((id) => {
        const text = reference[id]?.text ?? english[id]!;
        return [
          id,
          {
            text:
              Math.floor(text.length / width).toString() +
              fold(text)
                .replace(/\d[\d,.]*/g, "#")
                .replace(/[^a-z#]+/g, " "),
          },
        ];
      }),
    );
  const orderingChoices = [reference, {}, folded, stemmed, byLength(140)];
  const messageCount = Object.keys(english).length;
  if (messageCount >= 800 && messageCount < 4000) {
    // Try finer length groups in midsize topics, keeping the smallest paired layout.
    orderingChoices.push(
      ...(messageCount < 3000
        ? ([
            [30, false],
            [150, false],
            [25, true],
            [30, true],
            [140, true],
            [150, true],
          ] as const)
        : ([
            [275, false],
            [275, true],
            [290, false],
          ] as const)
      ).map(([width, both]) =>
        Object.fromEntries(
          Object.keys(english).map((id) => {
            const value = reference[id]?.text ?? english[id]!;
            const key = fold(value)
              .replace(/\d[\d,.]*/g, "#")
              .replace(/[^a-z#]+/g, " ")
              .trim();
            const length = both ? (value.length + english[id]!.length) / 2 : value.length;
            return [id, { text: String(Math.floor(length / width)).padStart(2, "0") + key }];
          }),
        ),
      ),
    );
  }
  if (Object.keys(english).length >= 3000) {
    orderingChoices.push(...[72, 100, 180, 240].map(byLength));
    orderingChoices.push(
      Object.fromEntries(
        Object.entries(folded).map(([id, { text }]) => [id, { text: Array.from(text).reverse().join("") }]),
      ),
    );
  }
  const candidates = orderingChoices.map((ordering) => pack(orderMessageIds(english, ordering)));
  const best = candidates.reduce((best, next) => (next.size < best.size ? next : best));
  const en = packMessagePhrases(
    best.ids.map((id) => english[id]!),
    best.en,
  );
  const es = packMessagePhrases(
    best.ids.map((id) => reference[id]?.text ?? null),
    best.es,
  );
  return { ids: best.ids, en, es, size: gzipSync(en).length + gzipSync(es).length };
}

/**
 * Bundles each `src/locales/<locale>/messages/*.json` as a list of texts in the same deterministic order. The ids
 * and the review hashes are for the people who edit the files (`stringsOf` reads the lists the same way as the files), so
 * leaving them out keeps the catalog as small as it was when the English text was the key.
 */
export function compactMessages(): Plugin {
  return {
    name: "compact-messages",
    setup(build) {
      const pairs = new Map<string, Promise<ReturnType<typeof compactMessagePair>>>();
      build.onLoad(
        { filter: /[\\/]locales[\\/][a-z]+[\\/]messages[\\/][\w-]+\.json$/ },
        async ({ path: file }) => {
          const read = async <T>(f: string) => JSON.parse(await readFile(f, "utf8")) as T;
          const englishFile = file.replace(/([\\/]locales[\\/])[a-z]+([\\/]messages)/, "$1en$2");
          const referenceFile = englishFile.replace(/([\\/]locales[\\/])en([\\/]messages)/, "$1es$2");
          // Both-language output must use the same order, even when plugins load them concurrently.
          let pending = pairs.get(englishFile);
          if (!pending) {
            pending = Promise.all([
              read<Record<string, string>>(englishFile),
              read<Record<string, { text: string }>>(referenceFile).catch((error: unknown) => {
                if (error instanceof Error && "code" in error && error.code === "ENOENT") {
                  return {};
                }
                throw error;
              }),
            ]).then(([english, reference]) => compactMessagePair(english, reference));
            pairs.set(englishFile, pending);
          }
          const pair = await pending;
          const own =
            file === englishFile || file === referenceFile
              ? {}
              : await read<Record<string, { text: string }>>(file);
          const contents =
            file === englishFile
              ? pair.en
              : file === referenceFile
                ? pair.es
                : packedMessages(pair.ids.map((id) => own[id]?.text ?? null));
          return { contents: `export default ${contents};`, loader: "js" };
        },
      );
    },
  };
}
