// Checks that source URLs resolve and are specific pages rather than bare domains.
//
//   node scripts/check-urls.mjs candidates.json   [{ id, url, keywords?: string[] }] with a content check
//
// Checking everything the data cites is `scripts/check-sources.mjs`.
import { readFileSync } from "node:fs";

const UA =
  "Mozilla/5.0 (compatible; business-obligations link check; +https://github.com/Alisa007/business-obligations)";

export const isBareDomain = (url) => {
  const u = new URL(url);
  return (u.pathname === "/" || u.pathname === "") && !u.search;
};

export async function check(url, keywords = []) {
  try {
    const res = await fetch(url, {
      redirect: "follow",
      headers: { "user-agent": UA, accept: "text/html,*/*" },
      signal: AbortSignal.timeout(25_000),
    });
    const text = res.ok ? (await res.text()).slice(0, 400_000) : "";
    const hit = keywords.length ? keywords.some((k) => new RegExp(k, "i").test(text)) : undefined;
    return {
      url,
      status: res.status,
      finalUrl: res.url,
      moved: res.url.replace(/\/$/, "") !== url.replace(/\/$/, ""),
      bareAfterRedirect: isBareDomain(res.url) && !isBareDomain(url),
      keywordHit: hit,
      bytes: text.length,
    };
  } catch (e) {
    return { url, status: 0, error: String(e.cause?.code ?? e.message) };
  }
}

async function pool(items, worker, size = 8) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await worker(items[i], i);
      }
    }),
  );
  return out;
}

async function main() {
  const arg = process.argv[2];
  const candidates = JSON.parse(readFileSync(arg, "utf8"));
  const results = await pool(candidates, (c) => check(c.url, c.keywords));
  for (let i = 0; i < candidates.length; i++) {
    const r = results[i];
    const ok = r.status >= 200 && r.status < 300 && !r.bareAfterRedirect && r.keywordHit !== false;
    console.log(
      `${ok ? "OK  " : "FAIL"} ${candidates[i].id}\t${r.status || r.error}\t${r.url}${r.moved ? `\t-> ${r.finalUrl}` : ""}${
        r.keywordHit === false ? "\t(keywords missing)" : ""
      }${r.bareAfterRedirect ? "\t(redirects to a bare domain)" : ""}`,
    );
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
