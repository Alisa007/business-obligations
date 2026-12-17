import fs from "node:fs";
import path from "node:path";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";
import { evaluate, type BusinessProfile, validateCondition } from "../src";
import { INDUSTRIES, STATES } from "../src";
import { COUNTY_JURISDICTIONS, LOCAL_JURISDICTIONS, findCity, findCounty } from "../src/data";
import { describeFee, describePenalty, feeCost, penaltyOf } from "../src/fee";
import { describeTrigger } from "../src/trigger";
import { resolveProfile } from "../src/engine";
import { californiaIndependentFoodOffice } from "../src/rules/california-permits";
import type { StoredState } from "../src/data/normalize";

const root = path.resolve(__dirname, "..");
const read = (p: string) => JSON.parse(fs.readFileSync(path.join(root, p), "utf8"));
/** A validator with the shared definitions loaded, as every schema $refs them. */
const newAjv = () => {
  const a = new Ajv2020({ allErrors: true, strict: false });
  addFormats(a);
  a.addSchema(read("schema/common.schema.json") as object);
  a.addSchema(read("schema/condition.schema.json") as object);
  return a;
};
const ajv = newAjv();

describe("state data files", () => {
  const validate = ajv.compile(read("schema/state.schema.json"));
  const files = fs.readdirSync(path.join(root, "data/states")).filter((f) => f.endsWith(".json"));

  it("has one file per state and DC", () => {
    expect(files).toHaveLength(51);
  });

  it.each(files)("%s matches the schema", (f) => {
    const data = read(`data/states/${f}`);
    const ok = validate(data);
    expect(validate.errors ?? []).toEqual([]);
    expect(ok).toBe(true);
    expect(data.code, "the file name is the state code").toBeUndefined();
    expect(typeof data.wageWithholding, "withholding is explicit").toBe("boolean");
  });

  it("the loader adds the code, resolves page ids and maps the stored names", () => {
    for (const f of files) {
      const code = f.slice(0, 2);
      const raw = read(`data/states/${f}`) as StoredState;
      const pages = read(`data/state-sources/${f}`) as Record<string, string>;
      const urls = (ids: string[]) => ids.map((id) => pages[id]);
      const loaded = STATES[code]!;
      expect(loaded.code).toBe(code);
      expect(loaded.filing, code).toEqual({ name: raw.filing.name, url: urls(raw.filing.sources) });
      expect(loaded.links.formation, code).toEqual(urls(raw.links.formation));
      const uiYear = (read("data/ui-source.json") as { year: number }).year;
      expect(loaded.unemployment, code).toEqual({ ...raw.unemployment, year: uiYear });
      expect(loaded.workersComp.threshold).toBe(
        raw.workersComp.threshold ?? describeTrigger(raw.workersComp.trigger) ?? "Varies",
      );
      expect(loaded.verification, code).toEqual({
        checkedOn: raw.verified.on,
        scope: raw.verified.scope ?? (read("data/verification.json") as { scope: string }).scope,
        sources: urls(raw.verified.sources),
        unconfirmed: raw.verified.unconfirmed,
        dba: raw.verified.unconfirmed.includes("dbaFiling") ? "unconfirmed" : "checked",
      });
      for (const key of ["llcReport", "corpReport", "lpReport", "llpReport"] as const) {
        const stored = raw[key];
        const report = loaded[key];
        if (stored) {
          expect(report?.feeDetail, `${code} ${key}`).toEqual(stored.fee);
          expect(report?.rrule, `${code} ${key}`).toBe(stored.schedule.rrule);
          expect(report?.deadline, `${code} ${key}`).toBe(stored.schedule.text);
        } else {
          expect(report ?? null, `${code} ${key}`).toBeNull();
        }
      }
    }
  });

  it("names each page once in the state's registry, and every id in the data is in it", () => {
    for (const f of files) {
      const pages = read(`data/state-sources/${f}`) as Record<string, string>;
      expect(new Set(Object.values(pages)).size, f).toBe(Object.keys(pages).length);
      const used = new Set<string>();
      const walk = (v: unknown): void => {
        if (Array.isArray(v)) {
          for (const x of v) {
            walk(x);
          }
        } else if (v && typeof v === "object") {
          for (const [k, x] of Object.entries(v)) {
            if (k === "sources" && Array.isArray(x)) {
              for (const id of x as string[]) {
                used.add(id);
              }
            } else if (k === "links") {
              for (const ids of Object.values(x as Record<string, string[]>)) {
                for (const id of ids) {
                  used.add(id);
                }
              }
            } else if (k === "source" && typeof x === "string") {
              used.add(x);
            } else {
              walk(x);
            }
          }
        }
      };
      walk(read(`data/states/${f}`));
      for (const id of used) {
        expect(pages[id], `${f}: unknown page ${id}`).toBeDefined();
      }
      for (const id of Object.keys(pages)) {
        expect(used.has(id), `${f}: ${id} is not used`).toBe(true);
      }
    }
  });

  interface SchemaNode {
    $ref?: string;
    $defs?: Record<string, SchemaNode>;
    type?: string;
    oneOf?: SchemaNode[];
    anyOf?: SchemaNode[];
    items?: SchemaNode;
    properties?: Record<string, SchemaNode>;
  }
  it("lists keys in the schema's order, so diffs stay small", () => {
    const schema = read("schema/state.schema.json") as SchemaNode;
    const common = read("schema/common.schema.json") as SchemaNode;
    const resolve = (n: SchemaNode): SchemaNode => {
      if (!n.$ref) {
        return n;
      }
      // Conditions are a separate recursive schema validated by AJV above; only order the state and fee fields here.
      if (n.$ref === "condition.schema.json") {
        return {};
      }
      const key = n.$ref.split("/").pop()!;
      return resolve((n.$ref.startsWith("common.") ? common : schema).$defs![key] ?? common.$defs![key]!);
    };
    const pick = (n: SchemaNode, v: unknown): SchemaNode => {
      n = resolve(n);
      const basis = v && typeof v === "object" ? (v as { basis?: string }).basis : undefined;
      for (const b of n.oneOf ?? n.anyOf ?? []) {
        const r = resolve(b);
        const named = r.properties?.basis as unknown as { const?: string; enum?: string[] } | undefined;
        if (basis && named && named.const !== basis && !named.enum?.includes(basis)) {
          continue;
        }
        if (
          (r.type === "object" && v && typeof v === "object" && !Array.isArray(v)) ||
          (r.type === "array" && Array.isArray(v))
        ) {
          return r;
        }
      }
      return n;
    };
    const misordered: string[] = [];
    const walk = (node: SchemaNode, v: unknown, where: string) => {
      const n = pick(node, v);
      if (Array.isArray(v)) {
        v.forEach((x, i) => n.items && walk(n.items, x, `${where}[${i}]`));
        return;
      }
      if (!v || typeof v !== "object" || !n.properties) {
        return;
      }
      const keys = Object.keys(v);
      const want = Object.keys(n.properties).filter((k) => keys.includes(k));
      if (keys.join() !== want.join()) {
        misordered.push(`${where}: ${keys.join(",")} (want ${want.join(",")})`);
      }
      for (const [k, x] of Object.entries(v)) {
        if (n.properties[k]) {
          walk(n.properties[k], x, `${where}.${k}`);
        }
      }
    };
    for (const f of files) {
      walk(schema, read(`data/states/${f}`), f);
    }
    expect(misordered).toEqual([]);
  });

  it("keeps unemployment figures and verification paths coherent", () => {
    for (const f of files) {
      const s = read(`data/states/${f}`);
      const u = s.unemployment;
      expect(u.minRate, `${f} minRate <= maxRate`).toBeLessThanOrEqual(u.maxRate);
      if (u.newEmployerRate !== null) {
        expect(u.newEmployerRate, `${f} new employer rate within range`).toBeGreaterThanOrEqual(u.minRate);
      }
      if (u.newEmployerRate !== null) {
        expect(u.newEmployerRate).toBeLessThanOrEqual(u.maxRate);
      }
      for (const path of s.verified.unconfirmed as string[]) {
        const found = path
          .split(".")
          .reduce<unknown>(
            (o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined),
            s,
          );
        expect(found, `${f}: unconfirmed path "${path}" does not exist`).not.toBeUndefined();
      }
    }
  });

  it("generates the workers' comp threshold text for plain employee counts", () => {
    for (const f of files) {
      const w = read(`data/states/${f}`).workersComp;
      if (w.threshold) {
        expect(w.threshold, `${f} threshold repeats trigger`).not.toBe(describeTrigger(w.trigger));
      } else {
        expect(describeTrigger(w.trigger), `${f} needs threshold text`).toBeDefined();
      }
    }
  });

  it("has no note that only restates what the fee already is", () => {
    const empty =
      /^(annual list fee|renewal of registration|certificate of renewal|fee for delinquent [a-z ]+|penalty for late [a-z ]+|late filing penalty on the [a-z ]+|penalty when the fee is not received by the due date)$/i;
    for (const f of files) {
      const s = read(`data/states/${f}`);
      for (const k of ["llcReport", "corpReport", "lpReport", "llpReport", "businessLicense"]) {
        const n = s[k];
        if (!n) {
          continue;
        }
        for (const text of [n.fee.note, n.penalty?.note]) {
          if (text) {
            expect(text, `${f} ${k}: "${text}" says nothing the amount does not`).not.toMatch(empty);
          }
        }
      }
    }
  });

  it("generates the fee text from feeDetail", () => {
    const text = (code: string, key: string) => describeFee(STATES[code]![key as "llcReport"]!.feeDetail);
    expect(text("TX", "llcReport")).toBe(
      "Free (no tax due at or below $2.65 million of annualized revenue (2026 report))",
    );
    expect(text("AK", "llcReport")).toBe("$100");
    expect(text("IA", "llcReport")).toBe("$30 online ($45 paper)");
    expect(text("HI", "corpReport")).toBe("$15 ($12.50 if filed online)");
    expect(text("GA", "llcReport")).toBe("$50 ($60 online; includes a service charge)");
    expect(text("MN", "llpReport")).toBe("$155 online ($135 paper)");
    expect(text("MT", "llcReport")).toBe("Waived (if filed by April 15)");
    expect(text("IL", "llpReport")).toBe("$100 per partner (minimum $200, maximum $5,000; form UPA 1003(D))");
    expect(text("TN", "lpReport")).toBe("$20");
    expect(text("TN", "llcReport")).toBe("$300 base, plus $50 per member over 6 (maximum $3,000)");
    expect(text("MO", "llpReport")).toBe("$105 plus $50 per partner (maximum $205)");
    expect(text("SC", "corpReport")).toBe(
      "0.1% (of capital stock and paid-in surplus, plus $15; minimum $25)",
    );
    expect(text("WY", "llcReport")).toBe("From $60 (or 0.0002 of Wyoming assets, if greater)");
  });

  it("keeps related state fields consistent", () => {
    for (const f of files) {
      const s = read(`data/states/${f}`);
      const code = f.slice(0, 2);
      // A statewide sales tax has a permit page and an economic nexus threshold; Alaska has a nexus rule for local taxes.
      if (s.salesTax.statewide) {
        expect(s.links.salesTax, `${code} links.salesTax`).toBeDefined();
        expect(s.economicNexusUsd, `${code} economicNexusUsd`).not.toBeNull();
      } else if (code !== "AK") {
        expect(s.economicNexusUsd, `${code} economicNexusUsd`).toBeNull();
      }
      if (s.salesTax.statewide) {
        expect(s.salesTax.alternative, `${code} alternative`).toBeNull();
      } else {
        expect(s.salesTax.alternative, `${code} alternative`).toBeTruthy();
      }
      if (s.businessLicense) {
        expect(STATES[code]!.businessLicense?.url, `${code} license page`).toSatisfy(
          (urls) => Array.isArray(urls) && urls.every((url: string) => url.startsWith("https://")),
        );
      }
    }
  });

  it("late-fee notes that quote a monthly rate agree with the structured rate", () => {
    for (const f of files) {
      const s = read(`data/states/${f}`);
      for (const k of ["llcReport", "corpReport", "lpReport", "llpReport"]) {
        const late = s[k]?.penalty;
        const quoted = late?.note?.match(/(\d+(?:\.\d+)?)% per month/);
        if (quoted) {
          expect(Number(quoted[1]), `${f} ${k}`).toBe(late.percentPerMonth);
        }
      }
    }
  });

  it("has one UI data year, in data/ui-source.json", () => {
    const { year, source } = read("data/ui-source.json");
    expect(source).toContain(String(year));
    for (const f of files) {
      const s = read(`data/states/${f}`);
      expect(s.unemployment.year, `${f} stores the year`).toBeUndefined();
      expect(STATES[f.slice(0, 2)]!.unemployment.year).toBe(year);
    }
  });

  it("writes each fee once, in `fee`, and never repeats its numbers in the note", () => {
    const money = (n: number) => `$${Number.isInteger(n) ? n.toLocaleString("en-US") : n.toFixed(2)}`;
    for (const f of files) {
      const s = read(`data/states/${f}`);
      for (const k of ["llcReport", "corpReport", "lpReport", "llpReport", "businessLicense"]) {
        const node = s[k];
        if (!node) {
          continue;
        }
        expect(node.fee, `${f} ${k}`).toBeDefined();
        const note: string = node.fee.note ?? "";
        for (const key of ["amount", "online", "paper", "perUnit", "min", "max"] as const) {
          const v = node.fee[key];
          if (typeof v === "number") {
            expect(note.includes(money(v)) && v !== 0, `${f} ${k}: note repeats ${key} ${money(v)}`).toBe(
              false,
            );
          }
        }
        expect(describeFee(node.fee), `${f} ${k}`).not.toMatch(/undefined|NaN/);
      }
    }
  });
});

describe("business profile schema", () => {
  const validate = ajv.compile(read("schema/business-profile.schema.json"));
  it("accepts a complete profile", () => {
    expect(
      validate({ entityType: "llc", zip: "94105", city: "San Francisco", county: "San Francisco" }),
    ).toBe(true);
  });
  it("requires alcoholActivity for alcohol", () => {
    expect(validate({ entityType: "llc", zip: "94105", city: "SF", county: "SF", industry: "alcohol" })).toBe(
      false,
    );
  });
});

describe("local seed data", () => {
  it.each(LOCAL_JURISDICTIONS.map((j) => [j.city, j] as const))("%s is well-formed", (_city, j) => {
    expect(STATES[j.state]).toBeDefined();
    const ids = j.items.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const it of j.items) {
      expect(it.title).toBeTruthy();
      expect(it.url, `${j.city} ${it.id} source`).toSatisfy((urls) =>
        urls?.every((url: string) => url.startsWith("https://")),
      );
      const local = it;
      for (const f of ["exemptions", "supersedes"] as const) {
        if (local[f]) {
          expect(
            local[f].every((x) => typeof x === "string" && x.length > 0),
            `${j.city} ${f}`,
          ).toBe(true);
        }
      }
      expect(
        local.appliesWhen && validateCondition(local.appliesWhen),
        `${j.city} ${it.id} appliesWhen`,
      ).toBeFalsy();
    }
  });
});

describe("city data files", () => {
  const files = fs.readdirSync(path.join(root, "data/cities")).filter((f) => f.endsWith(".json"));
  it("has one file per state and DC", () => {
    expect(files).toHaveLength(51);
  });
  it.each(files)("%s only holds cities of its own state", (f) => {
    const list = read(`data/cities/${f}`) as { state?: string; name: string }[];
    for (const c of list) {
      expect(c.state, "the file name is the state").toBeUndefined();
    }
    const names = list.map((c) => c.name);
    expect(new Set(names).size).toBe(names.length);
  });
  it("facts agree with the code that still reads them", () => {
    const named = (fact: string) =>
      LOCAL_JURISDICTIONS.filter((j) => j.facts?.[fact as keyof NonNullable<typeof j.facts>]).map(
        (j) => j.city,
      );
    expect(named("ownHealthDepartment").sort()).toEqual(["Long Beach", "Pasadena", "Vernon"]);
    expect(named("ownFireAuthority")).toHaveLength(9);
    expect(named("incorporated")).toHaveLength(102);
    for (const j of LOCAL_JURISDICTIONS.filter((x) => x.facts?.ownHealthDepartment)) {
      const p = resolveProfile({ entityType: "llc", state: "CA", city: j.city, county: "Los Angeles" });
      expect(californiaIndependentFoodOffice(p), j.city).toBeTruthy();
    }
  });
  it("entries without items say why", () => {
    for (const j of LOCAL_JURISDICTIONS.filter((x) => x.items.length === 0)) {
      expect(["none", "unverified"], j.city).toContain(j.status);
      expect(j.checkedOn, j.city).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(j.note, j.city).toBeTruthy();
      if (j.status === "none") {
        expect([j.sourceUrl].flat().join(), j.city).toMatch(/^https:\/\//);
      }
    }
  });
  it("entries with items have no status other than rules", () => {
    for (const j of LOCAL_JURISDICTIONS.filter((x) => x.items.length > 0)) {
      expect(j.status ?? "rules").toBe("rules");
    }
  });
  it("keeps Palo Alto and East Palo Alto in their respective counties", () => {
    expect(findCity("CA", "Palo Alto")?.counties).toEqual(["Santa Clara"]);
    expect(findCity("CA", "East Palo Alto")?.counties).toEqual(["San Mateo"]);
  });
  it("looks cities up regardless of punctuation and aliases", () => {
    expect(findCity("MO", "Saint Louis")?.city).toBe("St. Louis");
    expect(findCity("NY", "brooklyn")?.city).toBe("New York");
    expect(findCity("NY", "Nowhere")).toBeUndefined();
  });
});

describe("county data files", () => {
  const files = fs.readdirSync(path.join(root, "data/counties")).filter((f) => f.endsWith(".json"));
  it("has one file per state and DC", () => {
    expect(files).toHaveLength(51);
  });
  it.each(files)("%s only holds counties of its own state, once each", (f) => {
    const list = read(`data/counties/${f}`) as { state?: string; name: string }[];
    for (const c of list) {
      expect(c.state, "the file name is the state").toBeUndefined();
    }
    const names = list.map((c) => c.name);
    expect(new Set(names).size).toBe(names.length);
  });
  it("entries are well-formed", () => {
    for (const j of COUNTY_JURISDICTIONS) {
      expect(STATES[j.state], j.county).toBeDefined();
      const ids = j.items.map((i) => i.id);
      expect(new Set(ids).size, j.county).toBe(ids.length);
      for (const it of j.items) {
        expect(it.url, `${j.county} ${it.id} source`).toSatisfy((urls) =>
          urls?.every((url: string) => url.startsWith("https://")),
        );
        expect(
          it.appliesWhen && validateCondition(it.appliesWhen),
          `${j.county} ${it.id} appliesWhen`,
        ).toBeFalsy();
      }
      if (j.items.length === 0) {
        expect(["none", "unverified"], j.county).toContain(j.status);
        expect(j.checkedOn, j.county).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(j.note, j.county).toBeTruthy();
        if (j.status === "none") {
          expect([j.sourceUrl].flat().join(), j.county).toMatch(/^https:\/\//);
        }
      }
    }
  });
  it("covers the 300 largest counties", () => {
    const top = read("data/top-counties.json").counties as { state: string; county: string }[];
    expect(top).toHaveLength(300);
    const missing = top.filter((c) => !findCounty(c.state, c.county)).map((c) => `${c.county}, ${c.state}`);
    expect(missing).toEqual([]);
  });
  it("a county is only `none` when more than the personal property return was checked", () => {
    for (const j of COUNTY_JURISDICTIONS.filter((x) => x.status === "none")) {
      expect(
        j.note ?? "",
        `${j.state} ${j.county}: none cannot rest on a personal property check alone`,
      ).not.toMatch(/personal property/i);
    }
  });

  it("county appliesWhen conditions read real profile fields", () => {
    for (const j of COUNTY_JURISDICTIONS) {
      for (const it of j.items) {
        expect(
          it.appliesWhen && validateCondition(it.appliesWhen),
          `${j.state} ${j.county} ${it.id} appliesWhen`,
        ).toBeFalsy();
      }
    }
  });

  it("matches names regardless of County/Parish suffixes", () => {
    expect(findCounty("CA", "Los Angeles County")?.county).toBe("Los Angeles");
    expect(findCounty("LA", "East Baton Rouge")?.county).toBe("East Baton Rouge Parish");
  });
  it("adds county items to results", () => {
    const r = evaluate(
      {
        entityType: "llc",
        zip: "90012",
        city: "Los Angeles",
        county: "Los Angeles",
        industry: "retail",
      },
      { asOf: "2026-10-13" },
    );
    const item = r.items.find(
      (i) => i.jurisdiction === "county" && /business personal property/i.test(i.title),
    );
    expect(item?.url?.every((url) => url.startsWith("https://"))).toBe(true);
    expect(item?.kind).toBe("prompt");
    expect(item?.nextDue).toBeUndefined();
    expect(item?.description).toContain("if the assessor requests it");
  });
});

describe("profession directory", () => {
  const prof = read("data/professions.json").professions as Record<
    string,
    Record<string, { name: string; url?: string[] }>
  >;
  it.each(Object.keys(prof))("%s has a board for all 51 jurisdictions", (p) => {
    expect(Object.keys(prof[p]!).sort()).toEqual(Object.keys(STATES).sort());
    for (const b of Object.values(prof[p]!)) {
      expect(b.name.length).toBeGreaterThan(5);
      if (b.url) {
        expect(b.url.every((url) => /^https?:\/\//.test(url))).toBe(true);
      }
    }
  });
});

describe("local and profession data schemas", () => {
  const local = newAjv();
  local.addSchema(read("schema/local-item.schema.json") as object);
  local.addSchema(read("schema/templated-item.schema.json") as object);
  const cityFile = local.compile(read("schema/cities.schema.json"));
  const countyFile = local.compile(read("schema/counties.schema.json"));
  const list = (dir: string) => fs.readdirSync(path.join(root, dir)).filter((f) => f.endsWith(".json"));

  it.each(list("data/cities"))("cities/%s matches the schema", (f) => {
    cityFile(read(`data/cities/${f}`));
    expect(cityFile.errors ?? []).toEqual([]);
  });
  it.each(list("data/counties"))("counties/%s matches the schema", (f) => {
    countyFile(read(`data/counties/${f}`));
    expect(countyFile.errors ?? []).toEqual([]);
  });
  it("projects.json matches the schema and uses every source it names", () => {
    const validate = local.compile(read("schema/projects.schema.json"));
    const projects = read("data/projects.json") as { id: string; sources: string[] }[];
    validate(projects);
    expect(validate.errors ?? []).toEqual([]);
    const registry = read("data/project-sources.json") as Record<string, string>;
    const used = new Set(projects.flatMap((x) => x.sources));
    expect([...used].filter((id) => !(id in registry))).toEqual([]);
    expect(Object.keys(registry).filter((id) => !used.has(id))).toEqual([]);
    expect(new Set(projects.map((x) => x.id)).size).toBe(projects.length);
  });
  it("professions.json matches the schema", () => {
    const validate = local.compile(read("schema/professions.schema.json"));
    validate(read("data/professions.json"));
    expect(validate.errors ?? []).toEqual([]);
  });

  it("shared texts are used, and only for text more than one place shares", () => {
    const texts = read("data/texts.json") as Record<string, string>;
    const used = new Map<string, number>();
    const count = (v: unknown): void => {
      if (Array.isArray(v)) {
        v.forEach(count);
      } else if (v && typeof v === "object") {
        const o = v as Record<string, unknown>;
        if (typeof o.ref === "string" && Object.keys(o).length === 1) {
          used.set(o.ref, (used.get(o.ref) ?? 0) + 1);
        } else {
          Object.values(o).forEach(count);
        }
      }
    };
    for (const dir of ["cities", "counties", "duties", "employers", "industries"]) {
      for (const f of list(`data/${dir}`)) {
        count(read(`data/${dir}/${f}`));
      }
    }
    count(read("data/templates.json"));
    for (const [code] of used) {
      expect(texts[code], `unknown text ${code}`).toBeDefined();
    }
    for (const code of Object.keys(texts)) {
      expect(used.get(code) ?? 0, `${code} is used`).toBeGreaterThan(0);
    }
  });

  describe("item templates", () => {
    const templates = read("data/templates.json") as Record<string, Record<string, unknown>>;
    interface Stored {
      name: string;
      items?: Record<string, unknown>[];
    }
    const eachItem = (visit: (where: string, place: Stored, it: Record<string, unknown>) => void) => {
      for (const dir of ["cities", "counties"]) {
        for (const f of list(`data/${dir}`)) {
          for (const place of read(`data/${dir}/${f}`) as Stored[]) {
            for (const it of place.items ?? []) {
              visit(`${dir}/${f} ${place.name}`, place, it);
            }
          }
        }
      }
    };

    it("data/templates.json matches the schema", () => {
      const validate = local.compile(read("schema/templates.schema.json"));
      validate(templates);
      expect(validate.errors ?? []).toEqual([]);
    });

    it("every item names a template that exists, and every template is used at least six times", () => {
      const uses = new Map<string, number>();
      eachItem((where, _place, it) => {
        if (typeof it.template === "string") {
          expect(templates[it.template], `${where}: unknown template ${it.template}`).toBeDefined();
          uses.set(it.template, (uses.get(it.template) ?? 0) + 1);
        }
      });
      for (const name of Object.keys(templates)) {
        expect(uses.get(name) ?? 0, `${name} is used`).toBeGreaterThanOrEqual(6);
      }
    });

    it("an item does not write again what its template says", () => {
      eachItem((where, _place, it) => {
        if (typeof it.template !== "string") {
          return;
        }
        for (const [k, v] of Object.entries(it)) {
          if (k !== "template" && k !== "sources") {
            expect(JSON.stringify(v), `${where}: ${k} is the template's`).not.toBe(
              JSON.stringify(templates[it.template]![k]),
            );
          }
        }
      });
    });

    it("the loader names the place in the template and keeps the item's own sources", () => {
      const stored = (read("data/counties/TX.json") as Stored[]).find((p) => p.name === "Anderson")!;
      const raw = stored.items![0]!;
      expect(raw.template).toBe("county-tx-business-personal-property");
      const sources = read("data/sources/TX.json") as Record<string, string>;
      const bpp = findCounty("TX", "Anderson")!.items.find((i) =>
        i.id.endsWith(".business-personal-property"),
      )!;
      expect(bpp.title).toBe("File Anderson County business personal property return");
      expect(bpp.authority).toBe("Anderson Central Appraisal District");
      expect(bpp.url).toEqual((raw.sources as string[]).map((id) => sources[id]));
      expect(JSON.stringify(COUNTY_JURISDICTIONS)).not.toContain("{place}");
      expect(JSON.stringify(LOCAL_JURISDICTIONS)).not.toContain("{place}");
    });

    it("the schema takes a template and its overrides, and nothing else", () => {
      const place = {
        name: "Austin",
        counties: ["Travis"],
        status: "rules",
        verified: { on: "2026-10-13" },
        idPrefix: "austin",
      };
      const ok = { template: "city-ca-building-permit", sources: ["a-1"] };
      expect(cityFile([{ ...place, items: [ok] }])).toBe(true);
      expect(cityFile([{ ...place, items: [{ ...ok, fee: { basis: "free" } }] }])).toBe(true);
      expect(cityFile([{ ...place, items: [{ ...ok, template: "Not A Name" }] }])).toBe(false);
      expect(cityFile([{ ...place, items: [{ ...ok, nope: 1 }] }])).toBe(false);
      expect(
        cityFile([{ ...place, items: [{ sources: ["a-1"], title: "No template, so not a whole item" }] }]),
      ).toBe(false);
    });
  });

  it("the loader resolves a shared text into the note", () => {
    const texts = read("data/texts.json") as Record<string, string>;
    expect(findCity("TX", "Abilene")?.note).toBe(texts["tx-city-license-not-researched"]);
  });

  it("rejects malformed local entries", () => {
    const ok = {
      name: "Austin",
      counties: ["Travis"],
      verified: { on: "2026-10-13" },
      status: "unverified",
      note: "No general license was confirmed.",
    };
    expect(cityFile([ok])).toBe(true);
    const item = {
      id: "fee",
      title: "Pay the fee",
      category: "payment",
      authority: "City Hall",
      description: "Pay the annual fee to the city.",
      sources: ["austintexas-gov-fee"],
      schedule: { rrule: "FREQ=YEARLY;BYMONTH=5;BYMONTHDAY=15" },
    };
    const rules = { ...ok, status: "rules", note: undefined, idPrefix: "austin", items: [item] };
    expect(cityFile([rules])).toBe(true);
    const bad: unknown[] = [
      // A city lies in at least one county, each named once.
      { ...ok, counties: undefined },
      { ...ok, counties: [] },
      { ...ok, counties: "Travis" },
      { ...ok, counties: ["Travis", "Travis"] },
      { ...ok, counties: [""] },
      { ...ok, note: { ref: "Not A Code" } },
      { ...ok, verified: { on: "2026-02-30" } },
      { ...ok, verified: { on: "10/13/2026" } },
      { ...ok, state: "TX" },
      { ...ok, city: "Austin" },
      { ...ok, status: undefined },
      { ...ok, status: "none" },
      // Items need a place id prefix and the status rules, and rules need items.
      { ...ok, items: [item] },
      { ...rules, idPrefix: undefined },
      { ...rules, status: "unverified" },
      { ...rules, items: [] },
      { ...rules, items: [{ ...item, id: "Bad Id" }] },
      { ...rules, items: [{ ...item, sources: [] }] },
      { ...rules, items: [{ ...item, sources: ["http://insecure.example"] }] },
      { ...rules, items: [{ ...item, url: "https://example.gov/x" }] },
      // A recurrence is an rrule; a frequency is only for what does not recur, and a schedule has one or the other.
      { ...rules, items: [{ ...item, schedule: { frequency: "yearly" } }] },
      { ...rules, items: [{ ...item, schedule: { rrule: item.schedule.rrule, frequency: "once" } }] },
      { ...rules, items: [{ ...item, schedule: { frequency: "once", anchor: "formation" } }] },
      { ...rules, items: [{ ...item, schedule: {} }] },
      { ...rules, items: [{ ...item, schedule: { rrule: "FREQ=MONTHLY;INTERVAL=2" } }] },
      { ...rules, items: [{ ...item, schedule: undefined }] },
      { ...rules, items: [{ ...item, due: { type: "fixed", month: 13, day: 1 } }] },
      // A fee or penalty is left out until it is researched; `unknown` is no longer written.
      { ...rules, items: [{ ...item, penalty: { basis: "flat" } }] },
      { ...rules, items: [{ ...item, penalty: { basis: "free", amount: 50 } }] },
      { ...rules, items: [{ ...item, penalty: { amount: 50 } }] },
      { ...rules, items: [{ ...item, fee: { basis: "bogus" } }] },
      // A condition names a real profile field, with an operator and value that fit it.
      { ...rules, items: [{ ...item, appliesWhen: { field: "nope", op: "==", value: true } }] },
      { ...rules, items: [{ ...item, appliesWhen: { field: "employeeCount", op: "in", value: [1] } }] },
      { ...rules, items: [{ ...item, appliesWhen: { field: "naics", op: "startsWith", value: ["7"] } }] },
      { ...rules, items: [{ ...item, appliesWhen: { group: "no_such_group" } }] },
      { ...rules, items: [{ ...item, appliesWhen: { all: [] } }] },
      {
        ...rules,
        items: [{ ...item, appliesWhen: { field: "activities", op: "in", value: ["not-an-activity"] } }],
      },
    ];
    for (const entry of bad) {
      expect(cityFile([entry]), JSON.stringify(entry)).toBe(false);
    }
    expect(
      cityFile([
        {
          ...rules,
          items: [
            { ...item, appliesWhen: { all: [{ group: "employees" }, { not: { group: "trade_name" } }] } },
          ],
        },
      ]),
    ).toBe(true);
    expect(
      countyFile([
        {
          name: "Travis",
          status: "unverified",
          note: "No filing was confirmed.",
          verified: { on: "2026-10-13" },
        },
      ]),
    ).toBe(true);
    expect(countyFile([{ name: "Travis", status: "unverified", note: "No filing was confirmed." }])).toBe(
      false,
    );
  });

  it("keeps unresearched fees visible in the result", () => {
    expect(feeCost({ feeDetail: { basis: "unknown" } })).toEqual({
      cost: { basis: "unknown", currency: "USD" },
    });
    expect(feeCost({ feeDetail: { basis: "free" } })).toEqual({
      cost: { basis: "free", amount: 0, currency: "USD" },
    });
    expect(penaltyOf({ penalty: { basis: "unknown" } })).toEqual({});
    expect(penaltyOf({ penalty: { basis: "free" } })).toEqual({});
    expect(penaltyOf({ penalty: { basis: "flat", amount: 50, note: "per month late" } })).toEqual({
      penalty: { basis: "flat", amount: 50, note: "per month late", currency: "USD" },
    });
  });

  it("describes structured penalties", () => {
    expect(describePenalty({ basis: "percent", rate: 5, min: 25, max: 500 })).toBe(
      "5% (minimum $25; maximum $500)",
    );
    expect(describePenalty({ basis: "per_item", perUnit: 10, note: "per return" })).toBe(
      "$10 per item (per return)",
    );
    expect(describePenalty({ basis: "range", min: 100, max: 1000 })).toBe("$100–$1,000");
  });

  it("requires the numbers a fee basis needs", () => {
    const report = read("data/states/AK.json");
    const withFee = (fee: unknown) => ({ ...report, llcReport: { ...report.llcReport, fee } });
    const fresh = newAjv();
    const validate = fresh.compile(read("schema/state.schema.json"));
    expect(validate(withFee({ basis: "flat", amount: 100 }))).toBe(true);
    expect(validate(withFee({ basis: "flat" }))).toBe(false);
    expect(validate(withFee({ basis: "free" }))).toBe(true);
    expect(validate(withFee({ basis: "free", amount: 0 }))).toBe(false);
    expect(validate(withFee({ basis: "flat", amount: 100, rate: 5 }))).toBe(false);
    expect(validate(withFee({ basis: "per_partner", amount: 100 }))).toBe(false);
    expect(validate(withFee({ basis: "percent", min: 25 }))).toBe(false);
    expect(validate(withFee({ basis: "varies", note: "by license category" }))).toBe(true);
  });
});

describe("coverage", () => {
  it("COVERAGE.md only points at files and folders that exist", () => {
    const md = fs.readFileSync(path.join(root, "COVERAGE.md"), "utf8");
    const links = [...md.matchAll(/\]\((?!https?:)([^)#]+)\)/g)].map((m) => m[1]!);
    expect(links.length).toBeGreaterThan(3);
    for (const link of links) {
      expect(fs.existsSync(path.join(root, link)), link).toBe(true);
    }
    expect(md, "COVERAGE.md must not hold generated figures").not.toMatch(/\b\d{3}\b with/);
  });

  it("the coverage script counts straight from the JSON", async () => {
    // @ts-expect-error plain JS module
    const { coverage } = await import("../scripts/coverage.mjs");
    const c = coverage();
    expect(c.states.total).toBe(51);
    expect(c.byState).toHaveLength(51);
    expect(c.cities.total).toBe(LOCAL_JURISDICTIONS.length);
    expect(c.cities.withRules + c.cities.checkedNone + c.cities.unverified).toBe(c.cities.total);
    expect(c.counties.total).toBe(COUNTY_JURISDICTIONS.length);
    expect(c.counties.withRules + c.counties.checkedNone + c.counties.unverified).toBe(c.counties.total);
  });
});

describe("compliance result schema", () => {
  const validate = ajv.compile(read("schema/compliance-result.schema.json"));
  const profiles: BusinessProfile[] = [
    {
      entityType: "llc",
      zip: "78701",
      city: "Austin",
      county: "Travis",
      employeeCount: 3,
      annualPayroll: 120000,
    },
    { entityType: "c_corp", zip: "10001", city: "New York", county: "New York", sellsTaxableGoods: true },
    { entityType: "lp", zip: "37201", city: "Nashville", county: "Davidson", ownerCount: 3 },
    {
      entityType: "llc",
      zip: "94105",
      city: "San Francisco",
      county: "San Francisco",
      dissolutionDate: "2026-12-01",
      multistate: [{ state: "WA", employeeCount: 1 }],
    },
  ];
  it.each(profiles.map((p, i) => [i, p] as const))("validates results for profile %i", (_i, profile) => {
    const result = JSON.parse(JSON.stringify(evaluate(profile, { asOf: "2026-10-13" })));
    const ok = validate(result);
    expect(validate.errors ?? []).toEqual([]);
    expect(ok).toBe(true);
  });
});

describe("source links", () => {
  const isBare = (u: string) => {
    const url = new URL(u);
    return (url.pathname === "/" || url.pathname === "") && !url.search;
  };

  it("every state has specific (non-home-page) links for the obligations it cites", () => {
    for (const [code, s] of Object.entries(STATES)) {
      const links = s.links;
      expect(links, code).toBeDefined();
      for (const key of ["formation", "annualReport", "uiRegistration", "entityTax"] as const) {
        expect(links[key].every(isBare), `${code}.links.${key} contains a bare domain: ${links[key]}`).toBe(
          false,
        );
      }
      if (s.wageWithholding) {
        expect(links.withholding, `${code} withholding`).toBeDefined();
      }
      if (s.salesTax.statewide) {
        expect(links.salesTax, `${code} salesTax`).toBeDefined();
      }
      for (const [key, value] of Object.entries(links)) {
        expect(value, `${code}.links.${key}`).toSatisfy(
          (urls) => Array.isArray(urls) && urls.every((url: string) => url.startsWith("https://")),
        );
        if ((value as string[]).length > 0) {
          expect((value as string[]).every(isBare), `${code}.links.${key}`).toBe(false);
        }
      }
    }
  });
});

describe("industry rules across all jurisdictions", () => {
  const industriesWithRules = INDUSTRIES.filter((value) => value !== "general" && value !== "retail");

  it("emits restaurant and construction obligations for every state", () => {
    for (const state of Object.keys(STATES)) {
      const base = { entityType: "llc", state, zip: "00000", city: "Sample", county: "Sample" } as const;
      expect(
        evaluate({ ...base, industry: "restaurant" }).items.some((i) => i.ruleId === "industry.food-service"),
        state,
      ).toBe(true);
      expect(
        evaluate({ ...base, industry: "construction" }).items.some(
          (i) => i.ruleId === "industry.construction",
        ),
        state,
      ).toBe(true);
    }
  });

  it("evaluates every supported industry in every state", () => {
    for (const state of Object.keys(STATES)) {
      for (const industry of industriesWithRules) {
        const items = evaluate({
          entityType: "llc",
          state,
          zip: "00000",
          city: "Sample",
          county: "Sample",
          industry,
          profession: "other",
          alcoholActivity: "retail",
          cannabisActivity: "retail",
          commercialVehicles: { interstate: true, grossWeightLbs: 20000 },
        }).items;
        expect(items.length, `${state}:${industry}`).toBeGreaterThan(0);
      }
    }
  });
});

describe("citation urls in output", () => {
  const isBare = (u: string) => {
    const url = new URL(u);
    return (url.pathname === "/" || url.pathname === "") && !url.search;
  };
  const sample: Partial<BusinessProfile>[] = [
    {
      entityType: "llc",
      employeeCount: 3,
      annualPayroll: 90000,
      sellsTaxableGoods: true,
      usesTradeName: true,
    },
    { entityType: "c_corp", employeeCount: 2, annualPayroll: 60000, sellsTaxableGoods: true },
    { entityType: "sole_proprietorship", usesTradeName: true, sellsTaxableGoods: true },
    { entityType: "pllc", profession: "attorney", industry: "professional_services" },
    { entityType: "llp", profession: "cpa" },
    { entityType: "llc", industry: "healthcare", profession: "physician", employeeCount: 1 },
    { entityType: "llc", profession: "architect", industry: "professional_services" },
    { entityType: "pc", profession: "engineer", industry: "professional_services" },
    { entityType: "lp" },
    { entityType: "llc", industry: "restaurant", employeeCount: 4, annualPayroll: 80000 },
  ];

  it("never cites a bare domain, for every state", () => {
    const bare: string[] = [];
    for (const [code, s] of Object.entries(STATES)) {
      // Any ZIP works: the state is passed explicitly.
      for (const p of sample) {
        const profile = {
          zip: "00000",
          city: "Sample",
          county: "Sample",
          state: code,
          ...p,
        } as BusinessProfile;
        let result;
        try {
          result = evaluate(profile, { asOf: "2026-10-13" });
        } catch {
          continue;
        }
        for (const item of result.items) {
          if (item.url?.some(isBare)) {
            bare.push(`${code} ${item.id}: ${item.url.join(", ")}`);
          }
        }
      }
      s;
    }
    expect([...new Set(bare)]).toEqual([]);
  });
});
