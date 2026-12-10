import uiSource from "../data/ui-source.json";
import verifiedItems from "../data/verified-items.json";
import { stateInfo } from "./data";
import { addDays } from "./iso";
import { reportKey } from "./rules/state";
import type { ComplianceItem, Provenance, ResolvedProfile, SourceKind, SourceRef } from "./types";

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
 * Derives where an item's data comes from. State verification covers the state rule families as a
 * whole; its unconfirmed paths downgrade only the affected families. Everything else is `compiled`.
 * An item listed in `data/verified-items.json` (by its id) was read against its official pages, and is `checked`.
 */
export function provenanceFor(item: ComplianceItem, p: ResolvedProfile): Provenance {
  const url = item.url ?? [];
  const verified = (verifiedItems as Record<string, { checkedOn: string; sources: string[] }>)[item.id];
  if (verified) {
    return {
      confidence: "checked",
      checkedOn: verified.checkedOn,
      sources: [...new Set([...verified.sources, ...url])],
    };
  }
  if (item.id.startsWith("state.employer") && item.title.includes("unemployment insurance contributions")) {
    // Wage base and rates come from the U.S. DOL's table of state UI laws (see data/ui-source.json).
    return { confidence: "checked", checkedOn: uiSource.checkedOn, sources: [uiSource.source, ...url] };
  }
  if (item.id.startsWith("state.entity-tax") && item.state) {
    const detail = stateInfo(item.state).entityTaxDetail;
    if (detail) {
      return { confidence: "checked", checkedOn: detail.checkedOn, sources: [detail.source, ...url] };
    }
  }
  if (!item.state || !(item.id.startsWith("state.") || item.id.startsWith("industry."))) {
    return { confidence: "compiled", sources: url };
  }
  const s = stateInfo(item.state);
  const v = s.verification;
  const unconfirmed = new Set(v.unconfirmed);
  const has = (...keys: string[]) => keys.some((k) => unconfirmed.has(k));
  let field: "checked" | "unconfirmed" | "compiled" = "compiled";

  if (item.id.startsWith("state.annual-report")) {
    const k = reportKey(p, item.state);
    field = has(k, `${k}.feeDetail`, `${k}.deadline`) ? "unconfirmed" : "checked";
  } else if (item.id.startsWith("state.employer") && item.title.includes("workers' compensation")) {
    field = has("workersComp.trigger", "workersComp.threshold") ? "unconfirmed" : "checked";
  } else if (item.id.startsWith("state.trade-name")) {
    field = v.dba === "checked" ? "checked" : "unconfirmed";
  } else if (item.id.startsWith("industry.cannabis")) {
    field = has("cannabis.regulator", "cannabis.status") ? "unconfirmed" : "checked";
  } else if (item.id.startsWith("industry.") && url.length > 0) {
    // Industry rules link to the state's verified permit/licensing guidance (or an agency source).
    field = "checked";
  } else if (item.id.startsWith("state.")) {
    field = "checked";
  }
  if (field === "compiled") {
    return { confidence: "compiled", sources: url };
  }
  return {
    confidence: field,
    checkedOn: v.checkedOn,
    sources: [...new Set([...v.sources, ...url])],
  };
}
