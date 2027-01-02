import fs from "node:fs";
import path from "node:path";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { hydrate, MARK } from "../src/data/hydrate";
import { stringsOf, type Translation } from "../src/locales/messages";
import {
  buildTable,
  compactMessagePair,
  compactJsonKeys,
  encode,
  localStringPools,
  MIN_COUNT,
  MIN_LENGTH,
  orderMessageIds,
  packedMessages,
  packMessagePhrases,
  packedRegistry,
  plainRegistry,
  orderStringRegistry,
} from "../tsup.dedupe";

const root = path.resolve(__dirname, "..");
const long = (c: string) => c.repeat(MIN_LENGTH + 4);

describe("shared string table for local data", () => {
  it("keeps only long strings that repeat often enough to pay for a reference", () => {
    const times = (s: string, n: number) => Array.from({ length: n }, () => s);
    const docs = [
      [
        ...times(long("x"), MIN_COUNT),
        ...times(long("y"), MIN_COUNT - 1),
        ...times("t".repeat(MIN_LENGTH - 1), 50),
      ],
      [long("z")],
    ];
    expect(buildTable(docs)).toEqual([long("x")]);
  });

  it("round-trips short references when their repetition pays for the table entry", () => {
    const token = "city";
    const docs = [Array.from({ length: 20 }, () => token)];
    const table = buildTable(docs);
    expect(table).toContain(token);
    expect(hydrate(encode(docs, table), table)).toEqual(docs);
  });

  it("orders the table by frequency, then alphabetically, so builds are reproducible", () => {
    const times = (s: string, n: number) => Array.from({ length: n }, () => s);
    const docs = [
      [...times(long("b"), MIN_COUNT), ...times(long("a"), MIN_COUNT), ...times(long("c"), MIN_COUNT + 1)],
    ];
    expect(buildTable(docs)).toEqual([long("c"), long("a"), long("b")]);
  });

  it("keeps the shortest references and groups later entries by prefix without changing values", () => {
    const frequent = Array.from({ length: 36 }, (_, i) => `frequent-string-${String(i).padStart(2, "0")}`);
    const later = ["bbb-long-reference", "aaa-long-reference", "ccc-long-reference"];
    const values = [
      ...frequent.flatMap((s) => Array.from({ length: MIN_COUNT + 2 }, () => s)),
      ...Array.from({ length: MIN_COUNT + 1 }, () => later[0]!),
      ...later.slice(1).flatMap((s) => Array.from({ length: MIN_COUNT }, () => s)),
    ];
    const table = buildTable([values]);
    expect(table.slice(0, 36)).toEqual(frequent);
    expect(table.slice(36)).toEqual([later[1], later[0], later[2]]);
    expect(hydrate(encode(values, table), table)).toEqual(values);
  });

  it("refuses data that already starts with the marker", () => {
    expect(() => buildTable([{ a: `${MARK}1` }])).toThrow(/starts with/);
  });

  it("encodes strings by index and restores them", () => {
    const doc = { a: [long("x"), "keep"], b: { c: long("x"), n: 3, f: false, z: null } };
    const table = [long("x")];
    const encoded = encode(doc, table);
    expect(encoded).toEqual({ a: [`${MARK}0`, "keep"], b: { c: `${MARK}0`, n: 3, f: false, z: null } });
    expect(hydrate(structuredClone(encoded), table)).toEqual(doc);
  });

  it("keeps base-36 references unambiguous across digit boundaries", () => {
    const table = Array.from({ length: 37 }, (_, i) => `entry-${i}`);
    const doc = [table[9], table[10], table[35], table[36], "10", "z"];
    const encoded = encode(doc, table);
    expect(encoded).toEqual([`${MARK}9`, `${MARK}a`, `${MARK}z`, `${MARK}10`, "10", "z"]);
    expect(hydrate(structuredClone(encoded), table)).toEqual(doc);
  });

  it("appends a deterministic shard-local pool without modifying the shared table or data", () => {
    const shared = Array.from({ length: 1296 }, (_, i) => `shared-${i}`);
    const raw = {
      descriptions: [
        'A long statement with "quoted text" and an emoji 🌻; keep exactly.',
        "A long statement with accented text mañana; keep exactly.",
        'A long statement with "quoted text" and an emoji 🌻; keep exactly.',
      ],
      nested: { ref: shared[1295], condition: [true, null, 4, "short"], literal: "@not a reference" },
    };
    const encoded = encode(raw, shared);
    const before = JSON.stringify(encoded);
    const pools = [...localStringPools(encoded, shared)];
    expect(pools).toEqual([...localStringPools(encoded, shared)]);
    expect(pools).toHaveLength(2);
    for (const { data, strings } of pools) {
      expect(strings).toHaveLength(2);
      // The first local string crosses the base-36 reference width boundary.
      expect(JSON.stringify(data)).toContain(`${MARK}100`);
      expect(JSON.stringify(hydrate(structuredClone(data), [...shared, ...strings]))).toBe(
        JSON.stringify(raw),
      );
    }
    expect(JSON.stringify(encoded)).toBe(before);
    expect(shared).toHaveLength(1296);
    expect([...localStringPools({ text: "short" }, shared)]).toEqual([]);
  });

  it("groups registry URLs with deterministic ties without changing any lookup", () => {
    const sources = {
      east: "https://z.example.gov/license",
      second: "https://a.example.gov/license",
      coast: "https://a.example.gov/zoning",
      first: "https://a.example.gov/license",
    };
    const sorted = orderStringRegistry(sources);
    expect(Object.keys(sorted)).toEqual(["first", "second", "coast", "east"]);
    expect(sorted).toEqual(sources);
    expect(Object.keys(sources)).toEqual(["east", "second", "coast", "first"]);
  });

  it("round-trips all city, county, source and shared template/text files unchanged", () => {
    const docs = ["cities", "counties", "sources"].flatMap((dir) =>
      fs.readdirSync(path.join(root, "data", dir)).map((f) => ({
        dir,
        data: JSON.parse(fs.readFileSync(path.join(root, "data", dir, f), "utf8")) as unknown,
      })),
    );
    for (const f of ["templates", "texts"]) {
      docs.push({
        dir: f,
        data: JSON.parse(fs.readFileSync(path.join(root, "data", `${f}.json`), "utf8")) as unknown,
      });
    }
    const table = buildTable(docs.map(({ data }) => data));
    expect(table.length).toBeGreaterThan(0);
    for (const { dir, data } of docs) {
      const ordered =
        dir === "sources" || dir === "texts" ? orderStringRegistry(data as Record<string, string>) : data;
      const encoded = encode(ordered, table);
      expect(hydrate(structuredClone(encoded), table)).toEqual(data);
      if (dir !== "sources" && dir !== "texts" && JSON.stringify(encoded).length >= 300_000) {
        for (const pool of localStringPools(encoded, table)) {
          const packed = JSON.stringify(pool.data);
          const decoded = JSON.parse(runInNewContext(compactJsonKeys(pool.data, packed))) as unknown;
          const restoredStrings = runInNewContext(packedMessages(pool.strings)) as string[];
          expect(restoredStrings).toEqual(pool.strings);
          expect(JSON.stringify(hydrate(decoded, [...table, ...restoredStrings]))).toBe(JSON.stringify(data));
        }
      }
      if (dir === "sources") {
        for (const pack of [packedRegistry, plainRegistry]) {
          expect(
            runInNewContext(pack(ordered as Record<string, string>).replace(/^export default/, "")),
          ).toEqual(data);
        }
      }
    }
  }, 30_000);
});

describe("compact key aliases", () => {
  it("restores the exact JSON bytes, including strings that resemble keys", () => {
    const doc = Array.from({ length: 20 }, (_, i) => ({
      description: `some "description": text "$0": ${i} and ñ`,
      condition: { description: "nested", items: [{ description: "more" }] },
    }));
    const dense = JSON.stringify(doc);
    const expression = compactJsonKeys(doc, dense);
    expect(expression).toContain(".replace(");
    expect(runInNewContext(expression)).toBe(dense);
  });

  it("falls back without rewriting reserved keys", () => {
    const doc = { $0: "literal", list: Array.from({ length: 12 }, () => ({ description: "example" })) };
    const dense = JSON.stringify(doc);
    expect(compactJsonKeys(doc, dense)).not.toContain(".replace(");
    expect(runInNewContext(compactJsonKeys(doc, dense))).toBe(dense);
  });
});

describe("shared locale bundle order", () => {
  it("preserves duplicate English precedence and missing translations", () => {
    const en = { a: "Same", b: "Prior", c: "Same", d: "Untranslated" };
    const es = { a: { text: "Zeta", of: "" }, b: { text: "Beta", of: "" }, c: { text: "Alfa", of: "" } };
    const byId: Record<string, Translation> = es;
    const ids = orderMessageIds(en, byId);
    expect(ids).toEqual(["b", "d", "a", "c"]);
    expect(
      stringsOf([ids.map((id) => en[id as keyof typeof en]), ids.map((id) => byId[id]?.text ?? null)]),
    ).toEqual(stringsOf([en, byId]));
  });

  it("chooses one compressed ordering for both catalogs and keeps duplicate precedence", () => {
    const en: Record<string, string> = { a: "Same", b: "Earlier", c: "Same", d: "Untranslated" };
    const es = {
      a: { text: "Zeta", of: "" },
      b: { text: "Antes", of: "" },
      c: { text: "Alfa", of: "" },
    };
    const pair = compactMessagePair(en, es);
    expect(stringsOf([runInNewContext(pair.en), runInNewContext(pair.es)])).toEqual(stringsOf([en, es]));
  });

  it("keeps a literal phrase-marker byte as text", () => {
    const texts = Array.from({ length: 800 }, (_, i) => `Consulta de planificación municipal número ${i}`);
    texts[0] = "Literal \u0001a and café";
    const original = packedMessages(texts);
    expect(packMessagePhrases(texts, original)).toBe(original);
    expect(runInNewContext(original)).toEqual(texts);
  });

  it("keeps delimiter collisions and missing messages intact", () => {
    expect(packedMessages(["a~b", null])).toMatch(/^JSON.parse/);
    expect(packedMessages([])).toMatch(/^JSON.parse/);
    expect(packedMessages(["a", null, "b"])).toBe('"a~~b".split("~")');
    expect(stringsOf([["one", "missing", "two"], "a~~b".split("~")])).toEqual({ one: "a", two: "b" });
    expect(runInNewContext(packedMessages(["^not an index", null, "mañana"]))).toEqual([
      "^not an index",
      "",
      "mañana",
    ]);
  });

  it("packs long catalogs with an alternate separator without changing ordered lookups", () => {
    const entries = Array.from({ length: 30 }, (_, i) => `city.example.gov/renewal/guide/~page-${i}`);
    entries[3] = "A literal | and ~ in the same value";
    const packed = packedMessages(entries);
    expect(packed).toContain(".split(");
    expect(runInNewContext(packed)).toEqual(entries);
  });

  it("round-trips endings repeated beyond gzip's lookback, including literal markers", () => {
    let state = 17;
    const noise = () => {
      state = (1664525 * state + 1013904223) >>> 0;
      return state.toString(36);
    };
    const endings = Array.from({ length: 900 }, () => Array.from({ length: 18 }, noise).join(""));
    const entries: (string | null)[] = Array.from({ length: 3600 }, (_, i) => {
      const label = Array.from({ length: 9 }, noise).join("");
      const ending = endings[i % endings.length]!;
      return i % 41 === 0 ? null : (i % 31 === 0 ? "@mañana " : label) + ending;
    });
    const packed = packedMessages(entries);
    expect(packed).toContain("out.at(-d)");
    expect(runInNewContext(packed)).toEqual(entries.map((entry) => entry ?? ""));
  });

  it("round-trips packed URL keys and values, including delimiters and Unicode", () => {
    const registry = orderStringRegistry({
      formulario: "https://example.gov/formulario?name=muñoz",
      charter: "https://example.gov/licenses/~forms",
      "zoning~permit": "https://example.gov/licenses/~forms",
    });
    expect(runInNewContext(packedRegistry(registry).replace(/^export default/, ""))).toEqual(registry);
  });

  const base = path.join(root, "src", "locales");
  const messageFiles = fs.readdirSync(path.join(base, "en", "messages"));
  // The production packer benchmarks gzip and phrase candidates over thousands of real messages.
  it.each(messageFiles)(
    "preserves every packaged Spanish text lookup in %s after decoding",
    (f) => {
      const en = JSON.parse(fs.readFileSync(path.join(base, "en", "messages", f), "utf8")) as Record<
        string,
        string
      >;
      const es = JSON.parse(fs.readFileSync(path.join(base, "es", "messages", f), "utf8")) as Record<
        string,
        Translation
      >;
      const pair = compactMessagePair(en, es);
      const previous = Object.keys(en).sort();
      expect(stringsOf([runInNewContext(pair.en), runInNewContext(pair.es)])).toEqual(
        stringsOf([previous.map((id) => en[id]!), previous.map((id) => es[id]?.text ?? null)]),
      );
    },
    90_000,
  );
});
