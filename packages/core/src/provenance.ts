import { stateInfo } from "./data";
import { addDays } from "./iso";
import type { ComplianceItem, Provenance, SourceKind, SourceRef } from "./types";

/** Data checked against official pages should be re-verified after this many days. */
const REVIEW_INTERVAL_DAYS = 365;

function sourceKind(url: string): SourceKind {
  if (/\.pdf($|[?#])/i.test(url)) {
    return "pdf";
  }
  if (/municode|amlegal|ordinance|codelibrary/i.test(url)) {
    return "ordinance";
  }
  if (/statute|legis|law\.cornell|ecfr\.gov|\/code\//i.test(url)) {
    return "statute";
  }
  if (/\.(csv|json)($|[?#])|data\.gov|doleta\.gov\/unemploy/i.test(url)) {
    return "dataset";
  }
  return "agency_page";
}

/** Adds the compilation date, review date, staleness flag and detailed sources to a provenance record. */
export function describeProvenance(p: Provenance, asOf: string, compiledOn: string): Provenance {
  const out: Provenance = { ...p, compiledOn };
  // The review clock starts at the last check, or at compilation for data that was never individually checked.
  out.reviewBy = addDays(p.checkedOn ?? compiledOn, REVIEW_INTERVAL_DAYS);
  out.stale = out.reviewBy < asOf;
  out.sourceDetails = p.sources.map((url): SourceRef => ({
    url,
    kind: sourceKind(url),
    ...(p.checkedOn ? { retrievedOn: p.checkedOn } : {}),
    // Link to the capture calendar, not to a presumed snapshot (which can return 404).
    archiveUrl: `https://web.archive.org/web/*/${url.replace(/#.*$/, "")}`,
  }));
  return out;
}

/**
 * Where an item's data comes from. A rule that checked its item against official pages says so on the draft
 * (`provenance`); items built from a state's data are recorded in that state's `provenance` map. An item with
 * neither was never individually checked, so it is `compiled`. The item's own `url` list is always cited.
 */
export function provenanceFor(item: ComplianceItem, declared?: Provenance): Provenance {
  const url = item.url;
  const record: { confidence: Provenance["confidence"]; checkedOn?: string; sources?: string[] } | undefined =
    declared ?? (item.state ? stateRecord({ ...item, state: item.state }) : undefined);
  if (!record) {
    return { confidence: "compiled", sources: url };
  }
  return {
    confidence: record.confidence,
    ...(record.checkedOn ? { checkedOn: record.checkedOn } : {}),
    sources: [...new Set([...(record.sources ?? []), ...url])],
  };
}

function stateRecord(item: ComplianceItem & { state: string }) {
  const prefix = `${item.ruleId}:${item.state}`;
  const key = item.id.startsWith(prefix) ? `${item.ruleId}${item.id.slice(prefix.length)}` : item.ruleId;
  return stateInfo(item.state).provenance[key];
}
