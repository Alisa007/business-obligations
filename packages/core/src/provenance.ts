import provenance from "../data/provenance.json";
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

/** One entry of `data/provenance.json`: how an item was checked, keyed by its stable id. */
interface ProvenanceRecord {
  confidence: Provenance["confidence"];
  checkedOn?: string;
  /** Sources the check read, in addition to the item's own `url` list. */
  sources?: string[];
}

const registry = provenance as Record<string, ProvenanceRecord>;

/**
 * Where an item's data comes from: its record in `data/provenance.json`, keyed by the item's id, which does not
 * depend on the profile. An item with no record was never individually checked, so it is `compiled` and cites only
 * its own `url` list.
 */
export function provenanceFor(item: ComplianceItem): Provenance {
  const url = item.url ?? [];
  const record = registry[item.id];
  if (!record) {
    return { confidence: "compiled", sources: url };
  }
  return {
    confidence: record.confidence,
    ...(record.checkedOn ? { checkedOn: record.checkedOn } : {}),
    sources: [...new Set([...(record.sources ?? []), ...url])],
  };
}
