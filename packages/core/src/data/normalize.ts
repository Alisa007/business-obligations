import uiSource from "../../data/ui-source.json";
import verification from "../../data/verification.json";
import { describeTrigger } from "../trigger";
import type { Due } from "./types";
import type { ReportRule, StateInfo } from "./types";

/** A state's page registry (`data/state-sources/XX.json`): id to URL. */
export type StateSources = Record<string, string>;

/** An agency as stored: its pages are ids in the state's registry. */
interface StoredAgency {
  name: string;
  sources: string[];
}

/** The schedule as stored, in one object; `text` is the deadline wording and `note` its qualifier. */
interface StoredSchedule {
  rrule?: string;
  anchor?: string;
  opens?: { month: number; day: number };
  frequency?: string;
  due?: Due;
  text?: string;
  note?: string;
}

type StoredReport = Omit<
  ReportRule,
  "feeDetail" | "rrule" | "anchor" | "opens" | "frequency" | "due" | "deadline" | "deadlineNote"
> & {
  fee: ReportRule["feeDetail"];
  schedule: StoredSchedule;
};

/**
 * A state file as stored: the file name is the state code, withholding is implied by the withholding page, pages are
 * ids in the state's registry, `verified` replaces `verification` and a fee is `fee` with its schedule in one object.
 */
export type StoredState = Omit<
  StateInfo,
  | "code"
  | "unemployment"
  | "workersComp"
  | "verification"
  | "filing"
  | "revenue"
  | "labor"
  | "local"
  | "links"
  | "llcReport"
  | "corpReport"
  | "lpReport"
  | "llpReport"
  | "businessLicense"
  | "salesTax"
  | "dbaAuthority"
  | "entityTaxDetail"
> & {
  filing: StoredAgency;
  revenue: StoredAgency;
  labor: StoredAgency;
  local: Omit<StateInfo["local"], "url"> & { sources: string[] };
  links: Record<keyof StateInfo["links"], string[]>;
  llcReport: StoredReport | null;
  corpReport: StoredReport | null;
  lpReport?: StoredReport | null;
  llpReport?: StoredReport | null;
  businessLicense:
    | (Omit<StoredReport, "title" | "penalty"> & { title: string; authority: string; sources?: string[] })
    | null;
  salesTax: Omit<StateInfo["salesTax"], "agency"> & { agency: StoredAgency | null };
  dbaAuthority?: StoredAgency;
  entityTaxDetail: (Omit<NonNullable<StateInfo["entityTaxDetail"]>, "source"> & { source: string }) | null;
  unemployment: Omit<StateInfo["unemployment"], "year">;
  workersComp: Omit<StateInfo["workersComp"], "threshold"> & { threshold?: string };
  verified: {
    on: string;
    scope?: string;
    sources: string[];
    unconfirmed: string[];
  };
};

/** The fields of a stored schedule, under the names the engine reads. */
function schedule(s: StoredSchedule) {
  const { text, note, ...rest } = s;
  return {
    ...rest,
    ...(text !== undefined ? { deadline: text } : {}),
    ...(note !== undefined ? { deadlineNote: note } : {}),
  };
}

/** Completes a stored state file with fields that are not duplicated in the source data. */
export function state(code: string, raw: unknown, pages: StateSources): StateInfo {
  const s = raw as StoredState;
  const url = (ids: string[]) => ids.map((id) => pages[id]!);
  const agency = (a: StoredAgency) => ({ name: a.name, url: url(a.sources) });
  const report = <T extends StoredReport | null | undefined>(r: T) =>
    (r
      ? (({ fee, schedule: sc, ...rest }) => ({ ...rest, feeDetail: fee, ...schedule(sc) }))(r)
      : r) as ReportRule | null;
  const {
    verified,
    links,
    salesTax,
    entityTaxDetail,
    dbaAuthority,
    businessLicense,
    llcReport,
    corpReport,
    lpReport,
    llpReport,
    filing,
    revenue,
    labor,
    local,
    ...rest
  } = s;
  return {
    code,
    ...rest,
    filing: agency(filing),
    revenue: agency(revenue),
    labor: agency(labor),
    local: {
      title: s.local.title,
      authority: s.local.authority,
      description: s.local.description,
      url: url(s.local.sources),
    },
    llcReport: report(llcReport),
    corpReport: report(corpReport),
    ...(lpReport !== undefined ? { lpReport: report(lpReport) } : {}),
    ...(llpReport !== undefined ? { llpReport: report(llpReport) } : {}),
    businessLicense: businessLicense
      ? (({ fee, schedule: sc, sources, ...r }) => ({
          ...r,
          ...(sources ? { url: url(sources) } : {}),
          feeDetail: fee,
          ...schedule(sc),
        }))(businessLicense)
      : null,
    salesTax: { ...salesTax, agency: salesTax.agency ? agency(salesTax.agency) : null },
    ...(dbaAuthority ? { dbaAuthority: agency(dbaAuthority) } : {}),
    entityTaxDetail: entityTaxDetail ? { ...entityTaxDetail, source: pages[entityTaxDetail.source]! } : null,
    links: Object.fromEntries(
      Object.entries(links).map(([k, ids]) => [k, url(ids)]),
    ) as unknown as StateInfo["links"],
    unemployment: { ...s.unemployment, year: uiSource.year },
    workersComp: {
      ...s.workersComp,
      threshold: s.workersComp.threshold ?? describeTrigger(s.workersComp.trigger) ?? "Varies",
    },
    verification: {
      checkedOn: verified.on,
      scope: verified.scope ?? verification.scope,
      sources: url(verified.sources),
      unconfirmed: verified.unconfirmed,
      dba: verified.unconfirmed.includes("dbaFiling") ? "unconfirmed" : "checked",
    },
  };
}
