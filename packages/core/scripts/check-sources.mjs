// Re-checks every official source page the data cites (data/sources, data/state-sources and the URLs written
// inline in data/), and reports per state:
//   BARE         a bare agency domain instead of the specific page. Fails the run, like BROKEN.
//   BROKEN       gone (404, 410, DNS failure ...). Fails the run (exit code 1); nothing else does.
//   UNREACHABLE  blocked or busy (401, 403, 429, 5xx, timeout, TLS). Usually bot protection; check by hand.
//   MOVED        redirects to a different host.
//   CHANGED      the page text differs from the hash stored in data/source-hashes.json. Noisy by design: report only.
//   STALE        the state's `verified.on` is older than --stale-days.
//
//   node scripts/check-sources.mjs                       print the report
//   node scripts/check-sources.mjs --state CA --state NY only these states
//   node scripts/check-sources.mjs --report out.md       also write a Markdown report (for the tracking issue)
//   node scripts/check-sources.mjs --update-hashes       store the current hashes (new pages, and changed ones you re-verified)
//   node scripts/check-sources.mjs --stale-days 180      threshold for STALE (default 180)
//
// Pages are fetched politely: one request per host at a time, with a pause between requests.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { isBareDomain } from "./check-urls.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = join(root, "data");
const hashFile = join(dataDir, "source-hashes.json");

const UA =
  "Mozilla/5.0 (compatible; business-obligations source check; +https://github.com/Alisa007/business-obligations)";
const SOFT_STATUS = new Set([401, 403, 407, 408, 425, 429, 500, 502, 503, 504]);
const SOFT_ERROR =
  /UNABLE_TO_VERIFY|CERT|TIMEOUT|timeout|ECONNRESET|CONNECT_TIMEOUT|fetch failed|ECONNREFUSED|EPROTO|aborted/i;
const HOST_PAUSE_MS = 1000;
const MAX_TEXT = 1_500_000;

/** Pure helpers, exported for tests. */
export const hostOf = (url) => new URL(url).hostname.replace(/^www\./, "").toLowerCase();

/** Page text with markup, scripts, styles and whitespace removed, so layout-only edits do not count as a change. */
export function normalizeText(html) {
  return html
    .replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export const hashText = (text) => createHash("sha256").update(text).digest("hex").slice(0, 16);

export function classify(result) {
  const { status, error } = result;
  if (status >= 200 && status < 400) {
    return "ok";
  }
  if (SOFT_STATUS.has(status) || (status === 0 && SOFT_ERROR.test(String(error)))) {
    return "unreachable";
  }
  return "broken";
}

/** Whole days between an ISO date and `now`; Infinity when there is no date. */
export function ageInDays(iso, now = Date.now()) {
  const t = iso ? Date.parse(iso) : NaN;
  return Number.isNaN(t) ? Infinity : Math.floor((now - t) / 86_400_000);
}

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function collectInline(value, out) {
  if (typeof value === "string") {
    if (/^https?:\/\//.test(value)) {
      out.add(value);
    }
  } else if (Array.isArray(value)) {
    value.forEach((v) => collectInline(v, out));
  } else if (value && typeof value === "object") {
    Object.values(value).forEach((v) => collectInline(v, out));
  }
}

/** Map of url -> Set of state codes that cite it. The state is the file name (`CA.json`) in every data folder. */
export function collectUrls(only = []) {
  const urls = new Map();
  const add = (url, state) => {
    if (only.length && !only.includes(state)) {
      return;
    }
    urls.set(url, (urls.get(url) ?? new Set()).add(state));
  };
  for (const folder of ["states", "sources", "state-sources", "cities", "counties", "employers", "duties"]) {
    const dir = join(dataDir, folder);
    if (!existsSync(dir)) {
      continue;
    }
    for (const f of readdirSync(dir).filter((n) => n.endsWith(".json"))) {
      const found = new Set();
      collectInline(readJson(join(dir, f)), found);
      found.forEach((u) => add(u, f.replace(".json", "")));
    }
  }
  return urls;
}

async function fetchPage(url) {
  try {
    const res = await fetch(url, {
      redirect: "follow",
      headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml,*/*" },
      signal: AbortSignal.timeout(25_000),
    });
    const type = res.headers.get("content-type") ?? "";
    let hash;
    if (res.ok && /html|text|xml/i.test(type)) {
      hash = hashText(normalizeText((await res.text()).slice(0, MAX_TEXT)));
    } else {
      await res.body?.cancel();
    }
    return { url, status: res.status, finalUrl: res.url, hash };
  } catch (e) {
    return { url, status: 0, error: String(e.cause?.code ?? e.message) };
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** One request at a time per host, several hosts in parallel. */
async function checkAll(urls, hostsAtOnce = 12) {
  const byHost = new Map();
  for (const u of urls) {
    byHost.set(hostOf(u), [...(byHost.get(hostOf(u)) ?? []), u]);
  }
  const queue = [...byHost.values()];
  const results = new Map();
  await Promise.all(
    Array.from({ length: hostsAtOnce }, async () => {
      for (let list = queue.pop(); list; list = queue.pop()) {
        for (const u of list) {
          results.set(u, await fetchPage(u));
          await sleep(HOST_PAUSE_MS);
        }
      }
    }),
  );
  return results;
}

function arg(name, fallback) {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : fallback;
}

async function main() {
  const only = process.argv.flatMap((a, i) => (a === "--state" ? [process.argv[i + 1].toUpperCase()] : []));
  const staleDays = Number(arg("--stale-days", 180));
  const reportPath = arg("--report");
  const update = process.argv.includes("--update-hashes");

  const urlStates = collectUrls(only);
  const stored = existsSync(hashFile) ? readJson(hashFile) : {};
  const results = await checkAll([...urlStates.keys()]);

  const states = new Map();
  const bucket = (s) => {
    if (!states.has(s)) {
      states.set(s, { bare: [], broken: [], unreachable: [], moved: [], changed: [], stale: null });
    }
    return states.get(s);
  };
  const nextHashes = { ...stored };
  let unreachableCount = 0;
  let brokenCount = 0;
  let bareCount = 0;
  for (const [url, states] of urlStates) {
    if (isBareDomain(url)) {
      states.forEach((s) => bucket(s).bare.push(url));
      bareCount++;
    }
  }
  for (const [url, r] of results) {
    const kind = classify(r);
    const label = r.status || r.error;
    for (const s of urlStates.get(url)) {
      const b = bucket(s);
      if (kind === "broken") {
        b.broken.push(`${label} ${url}`);
      } else if (kind === "unreachable") {
        b.unreachable.push(`${label} ${url}`);
      } else if (hostOf(r.finalUrl) !== hostOf(url)) {
        b.moved.push(`${url} -> ${r.finalUrl}`);
      }
      if (kind === "ok" && r.hash && stored[url] && stored[url] !== r.hash) {
        b.changed.push(url);
      }
    }
    brokenCount += kind === "broken";
    unreachableCount += kind === "unreachable";
    if (kind === "ok" && r.hash && (update || !stored[url])) {
      nextHashes[url] = r.hash;
    }
  }

  const stateFiles = readdirSync(join(dataDir, "states")).filter((n) => n.endsWith(".json"));
  for (const f of stateFiles) {
    const code = f.replace(".json", "");
    if (only.length && !only.includes(code)) {
      continue;
    }
    const on = readJson(join(dataDir, "states", f)).verified?.on;
    if (ageInDays(on) > staleDays) {
      bucket(code).stale = on ?? "never";
    }
  }

  const lines = [];
  for (const [code, b] of [...states].sort(([a], [z]) => a.localeCompare(z))) {
    if (
      !b.bare.length &&
      !b.broken.length &&
      !b.unreachable.length &&
      !b.moved.length &&
      !b.changed.length &&
      !b.stale
    ) {
      continue;
    }
    lines.push(`## ${code}`);
    if (b.stale) {
      lines.push(`- STALE: last verified ${b.stale} (older than ${staleDays} days)`);
    }
    for (const [tag, list] of [
      ["BARE DOMAIN (cite the specific page)", b.bare],
      ["BROKEN", b.broken],
      ["UNREACHABLE (check by hand)", b.unreachable],
      ["MOVED to another host", b.moved],
      ["CHANGED since the stored hash", b.changed],
    ]) {
      list.sort().forEach((x) => lines.push(`- ${tag}: ${x}`));
    }
    lines.push("");
  }
  const summary = `${urlStates.size} pages checked: ${bareCount} bare domains, ${brokenCount} broken, ${unreachableCount} unreachable (not counted as broken).`;
  const text = lines.join("\n");
  console.log(text);
  console.log(summary);

  if (reportPath) {
    writeFileSync(reportPath, `${summary}\n\n${text || "Nothing to report."}\n`);
  }
  if (!only.length || update) {
    const sorted = Object.fromEntries(Object.entries(nextHashes).sort(([a], [b]) => a.localeCompare(b)));
    if (JSON.stringify(sorted) !== JSON.stringify(stored)) {
      writeFileSync(hashFile, `${JSON.stringify(sorted, null, 1)}\n`);
      console.log(`Stored hashes in data/source-hashes.json (${Object.keys(sorted).length} pages).`);
    }
  }
  process.exit(brokenCount || bareCount ? 1 : 0);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
