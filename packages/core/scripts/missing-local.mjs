// Lists cities and counties that appear in the ZIP data but have no seed in data/cities or data/counties,
// biggest first (ZIP count is the population proxy). Used by the scheduled coverage bot; also handy by hand:
//   node scripts/missing-local.mjs [--cities 5] [--counties 5] [--revisit 0] [--state TX] [--json]
// `--revisit N` also lists the N oldest entries that were researched but left "unverified", to be researched again.
// Candidates the bot decided are not real jurisdictions (postal-only place names) go in scripts/local-skip.json.
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => JSON.parse(readFileSync(join(root, p), "utf8"));
const states = new Set(
  readdirSync(join(root, "data/states"))
    .filter((f) => f.endsWith(".json"))
    .map((f) => f.slice(0, 2)),
);
/** A place as the scripts see it: the file name is the state, the name goes under `city` or `county`. */
const view = (dir, state, e) => ({
  state,
  ...e,
  [dir.endsWith("cities") ? "city" : "county"]: e.name,
  checkedOn: e.verified?.on,
  items: e.items ?? [],
});
const jsonIn = (dir) =>
  readdirSync(join(root, dir))
    .filter((f) => f.endsWith(".json"))
    .flatMap((f) => read(`${dir}/${f}`).map((e) => view(dir, f.slice(0, 2), e)));

/** Case, punctuation and "St."/"Saint" differences should not make a seeded place look missing. */
export const norm = (s) =>
  s
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/\bst\.?(?=\s)/g, "saint")
    .replace(/\bft\.?(?=\s)/g, "fort")
    .replace(/\bmt\.?(?=\s)/g, "mount")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export function findMissing({ cities = 5, counties = 5, state } = {}) {
  const zips = read("data/zips.json");
  const skip = read("scripts/local-skip.json");
  const known = (list, key, skipList) => {
    const set = new Set();
    for (const e of [...list, ...skipList]) {
      for (const n of [e[key], ...(e.aliases ?? [])]) {
        set.add(`${e.state}:${norm(n)}`);
      }
    }
    return set;
  };
  const seededCities = known(jsonIn("data/cities"), "city", skip.cities);
  const seededCounties = known(jsonIn("data/counties"), "county", skip.counties);

  const count = (idx, names, seeded) => {
    const tally = new Map();
    for (const entry of Object.values(zips.zips)) {
      const st = zips.states[entry[2]];
      const name = names[entry[idx]];
      if (!name || !states.has(st) || (state && st !== state)) {
        continue;
      }
      const key = `${st}:${norm(name)}`;
      if (seeded.has(key)) {
        continue;
      }
      const row = tally.get(key) ?? { state: st, name, zips: 0 };
      row.zips += 1;
      tally.set(key, row);
    }
    return [...tally.values()].sort(
      (a, b) => b.zips - a.zips || a.state.localeCompare(b.state) || a.name.localeCompare(b.name),
    );
  };
  return {
    cities: count(0, zips.places, seededCities)
      .slice(0, cities)
      .map(({ state: st, name, zips: n }) => ({ state: st, city: name, zips: n })),
    counties: count(1, zips.counties, seededCounties)
      .slice(0, counties)
      .map(({ state: st, name, zips: n }) => ({ state: st, county: name, zips: n })),
  };
}

/**
 * Entries researched earlier but left `unverified`, oldest check first and bigger places first, as candidates for another
 * round of research. Entries with `status: "none"` or with rules are settled and never listed.
 */
export function findUnverified({ count = 0, state } = {}) {
  if (count <= 0) {
    return [];
  }
  const zips = read("data/zips.json");
  const size = new Map();
  for (const entry of Object.values(zips.zips)) {
    const st = zips.states[entry[2]];
    for (const [idx, names] of [
      [0, zips.places],
      [1, zips.counties],
    ]) {
      const name = names[entry[idx]];
      if (name) {
        size.set(`${idx}:${st}:${norm(name)}`, (size.get(`${idx}:${st}:${norm(name)}`) ?? 0) + 1);
      }
    }
  }
  const rows = [
    ...jsonIn("data/cities").map((e) => ({ kind: "city", name: e.city, idx: 0, e })),
    ...jsonIn("data/counties").map((e) => ({ kind: "county", name: e.county, idx: 1, e })),
  ]
    .filter(({ e }) => e.status === "unverified" && (!state || e.state === state))
    .map(({ kind, name, idx, e }) => ({
      kind,
      state: e.state,
      name,
      checkedOn: e.checkedOn ?? "",
      note: typeof e.note === "string" ? e.note : (e.note?.ref ?? ""),
      zips: size.get(`${idx}:${e.state}:${norm(name)}`) ?? 0,
    }));
  rows.sort(
    (a, b) => a.checkedOn.localeCompare(b.checkedOn) || b.zips - a.zips || a.name.localeCompare(b.name),
  );
  return rows.slice(0, count).map(({ zips: _zips, ...r }) => r);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (name, fallback) => {
    const i = process.argv.indexOf(`--${name}`);
    return i > -1 ? process.argv[i + 1] : fallback;
  };
  const out = findMissing({
    cities: Number(arg("cities", 5)),
    counties: Number(arg("counties", 5)),
    state: arg("state"),
  });
  out.revisit = findUnverified({ count: Number(arg("revisit", 0)), state: arg("state") });
  if (process.argv.includes("--json")) {
    console.log(JSON.stringify(out, null, 2));
  } else {
    console.log("Cities without a seed (by ZIP count):");
    for (const c of out.cities) {
      console.log(`  ${c.state}  ${c.city}  (${c.zips} ZIPs)`);
    }
    console.log("Counties without a seed (by ZIP count):");
    for (const c of out.counties) {
      console.log(`  ${c.state}  ${c.county}  (${c.zips} ZIPs)`);
    }
    if (out.revisit.length) {
      console.log("Unverified entries to research again (oldest first):");
    }
    for (const c of out.revisit) {
      console.log(`  ${c.state}  ${c.name} (${c.kind}, checked ${c.checkedOn || "never"})`);
    }
  }
}
