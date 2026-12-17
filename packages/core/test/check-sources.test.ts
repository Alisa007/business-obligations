import { expect, test } from "vitest";
// @ts-expect-error a plain script
import * as sources from "../scripts/check-sources.mjs";

const { ageInDays, classify, collectUrls, hashText, hostOf, normalizeText } = sources;

test("a page edited only in markup or whitespace keeps the same hash", () => {
  const a = "<html><script>var t=1</script><body><h1>Fee</h1>\n<p>$70  due April 1</p></body></html>";
  const b = "<body class='x'><!-- ad --><h1>Fee</h1><p>$70 due April 1</p><script>var t=2</script></body>";
  expect(hashText(normalizeText(a))).toBe(hashText(normalizeText(b)));
});

test("a changed fee changes the hash", () => {
  expect(hashText(normalizeText("<p>Fee $70</p>"))).not.toBe(hashText(normalizeText("<p>Fee $90</p>")));
});

test("gone pages are broken but blocked and busy ones are only unreachable", () => {
  expect(classify({ status: 404 })).toBe("broken");
  expect(classify({ status: 410 })).toBe("broken");
  expect(classify({ status: 0, error: "ENOTFOUND" })).toBe("broken");
  expect(classify({ status: 403 })).toBe("unreachable");
  expect(classify({ status: 503 })).toBe("unreachable");
  expect(classify({ status: 0, error: "UND_ERR_CONNECT_TIMEOUT" })).toBe("unreachable");
  expect(classify({ status: 200 })).toBe("ok");
});

test("www and the bare host count as the same host", () => {
  expect(hostOf("https://www.sos.ca.gov/a")).toBe(hostOf("https://sos.ca.gov/b"));
  expect(hostOf("https://sos.ca.gov/a")).not.toBe(hostOf("https://example.org/a"));
});

test("a state that was never verified is older than any threshold", () => {
  expect(ageInDays(undefined)).toBe(Infinity);
  expect(ageInDays("2026-01-01", Date.parse("2026-07-01"))).toBe(181);
});

test("every cited source page is checked, including the shared source lists", () => {
  const urls = collectUrls(["CA"]);
  expect(urls.size).toBeGreaterThan(50);
  expect([...urls.values()].every((s) => s.has("CA"))).toBe(true);
});

test("a bare agency domain is found among the cited pages' hosts only when no page path is given", async () => {
  // @ts-expect-error a plain script
  const { isBareDomain } = await import("../scripts/check-urls.mjs");
  expect(isBareDomain("https://www.sos.ca.gov/")).toBe(true);
  expect(isBareDomain("https://www.sos.ca.gov/business-programs/")).toBe(false);
});
