import texts from "../../data/texts.json";
import { countyLabel } from "../names";
import templateData from "../../data/templates.json";
import type { Condition } from "../types";
import type { FeeDetail, FeeTier, LocalItem, LocalJurisdiction, CountyJurisdiction, Penalty } from "./types";

/**
 * The stored form of city, county, duty, employer and industry data (`data/{cities,counties,duties,employers,industries}`,
 * checked by `schema/local-item.schema.json`), and the functions that turn it into the `LocalItem` and place types the
 * engine reads. Stored data leaves out what can be derived (the place's id prefix, a missing fee or penalty, text that
 * many items share) and names things once (`sources` are ids into the state's `data/sources/XX.json`).
 */

/** A text written in place, or the key of a shared one in `data/texts.json`. */
export type StoredText = string | { ref: string };

/** A state's source registry: id to URL. */
export type SourceRegistry = Readonly<Record<string, string>>;

export type StoredSchedule =
  | { rrule: string; anchor?: string; opens?: { month: number; day: number }; text?: string; note?: string }
  | { frequency: "once" | "per_event" | "ongoing"; text?: string; note?: string };

export interface StoredVerified {
  /** Date (YYYY-MM-DD) the item was checked against its official sources. */
  on?: string;
  /** How far it was confirmed; omitted when the requirement itself was. `check`: confirmed, but a prompt to look at. */
  level?: "check" | "page_only" | "listing" | "link_only";
}

type StoredFee = Omit<FeeDetail, "note" | "tiers"> & {
  note?: StoredText;
  tiers?: Array<Omit<FeeTier, "note"> & { note?: StoredText }>;
};
type StoredPenalty = Penalty extends infer P
  ? P extends { note?: string }
    ? Omit<P, "note"> & { note?: StoredText }
    : P
  : never;

export interface StoredItem extends Omit<
  LocalItem,
  | "id"
  | "description"
  | "frequency"
  | "rrule"
  | "anchor"
  | "opens"
  | "deadline"
  | "deadlineNote"
  | "due"
  | "url"
  | "checkedOn"
  | "verificationLevel"
  | "kind"
  | "issuerLevel"
  | "feeDetail"
  | "penalty"
> {
  /** The part after the place's `idPrefix`; a full id (with a dot) for an item whose prefix differs. */
  id: string;
  description: StoredText;
  sources: string[];
  schedule: StoredSchedule;
  fee?: StoredFee;
  penalty?: StoredPenalty;
  verified?: StoredVerified;
  /** Set when a special district, not the city or county, issues the item. */
  issuer?: "district";
}

/**
 * An item that repeats across places, kept once in `data/templates.json` with `{place}` standing for the place's name.
 * It is everything a `StoredItem` is except the `sources`, which every place gives for itself.
 */
export type StoredTemplate = Omit<StoredItem, "sources">;

/**
 * An item written as a template plus what differs: its `sources`, and any field (a fee, a title, a date) whose value is
 * not the template's. A field written here replaces the template's whole field; nothing is merged.
 */
export type TemplatedItem = Partial<StoredItem> & { template: string };

export interface StoredPlace {
  name: string;
  /** Cities only: the counties the city lies in. */
  counties?: string[];
  aliases?: string[];
  status: "rules" | "none" | "unverified";
  verified?: { on: string };
  sources?: string[];
  notRequired?: LocalJurisdiction["notRequired"];
  note?: StoredText;
  /** The id prefix of the items that do not carry a full id. */
  idPrefix?: string;
  items?: Array<StoredItem | TemplatedItem>;
}

const textOf = (t: StoredText): string => {
  if (typeof t === "string") {
    return t;
  }
  const text = (texts as Record<string, string>)[t.ref];
  if (text === undefined) {
    throw new Error(`Unknown text "${t.ref}" (add it to data/texts.json)`);
  }
  return text;
};

const templates = templateData as unknown as Record<string, StoredTemplate>;

/**
 * The text with the place's name where the template says `{place}`, and, for a county, its name with its kind
 * (`countyLabel`: "Travis County", "Caddo Parish", "City of Colonial Heights") where it says `{county}`, in every string of
 * a template field.
 */
const named = <T>(value: T, place: string, county?: string): T => {
  if (typeof value === "string") {
    if (value.includes("{county}") && county === undefined) {
      throw new Error(`"{county}" is only for the templates of counties: ${value}`);
    }
    return value.replaceAll("{county}", county ?? "").replaceAll("{place}", place) as T;
  }
  if (Array.isArray(value)) {
    return value.map((v) => named(v, place, county)) as T;
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, named(v, place, county)])) as T;
  }
  return value;
};

/** The complete stored item a templated one stands for: the template with the place's name, then what the item sets. */
function fromTemplate(s: TemplatedItem, place: string | undefined, county?: string): StoredItem {
  const { template, ...own } = s;
  const base = templates[template];
  if (base === undefined) {
    throw new Error(`Unknown template "${template}" (add it to data/templates.json)`);
  }
  if (place === undefined) {
    throw new Error(`Template "${template}" is used where there is no place to name`);
  }
  return { ...named(base, place, county), ...own } as StoredItem;
}

function sourceOf(registry: SourceRegistry, id: string, where: string): string {
  const url = registry[id];
  if (url === undefined) {
    throw new Error(`Unknown source "${id}" in ${where} (add it to data/sources)`);
  }
  return url;
}

function feeOf(fee: StoredFee | undefined): FeeDetail {
  if (!fee) {
    return { basis: "unknown" };
  }
  const { note, tiers, ...rest } = fee;
  return {
    ...rest,
    ...(note !== undefined ? { note: textOf(note) } : {}),
    ...(tiers
      ? {
          tiers: tiers.map(({ note: n, ...tier }) => ({
            ...tier,
            ...(n !== undefined ? { note: textOf(n) } : {}),
          })),
        }
      : {}),
  } as FeeDetail;
}

function penaltyOf(penalty: StoredPenalty | undefined): Penalty {
  if (!penalty) {
    return { basis: "unknown" };
  }
  const note = (penalty as { note?: StoredText }).note;
  return (note !== undefined ? { ...penalty, note: textOf(note) } : penalty) as Penalty;
}

/** Completes one stored item: its full id, text, URLs, schedule, fee, penalty and verification. */
export function item(
  prefix: string,
  registry: SourceRegistry,
  stored: StoredItem | TemplatedItem,
  place?: string,
  /** Set for the places of a county file: the state, which decides how the county is named. */
  countyOf?: string,
): LocalItem {
  const s =
    "template" in stored
      ? fromTemplate(
          stored,
          place,
          place !== undefined && countyOf ? countyLabel(place, countyOf) : undefined,
        )
      : stored;
  const { id, description, sources, schedule, fee, penalty, verified, issuer, ...rest } = s;
  const full = id.includes(".") ? id : `${prefix}.${id}`;
  const { text, note, ...when } = schedule;
  return {
    ...rest,
    id: full,
    description: textOf(description),
    url: sources.map((source) => sourceOf(registry, source, full)),
    ...when,
    ...(text !== undefined ? { deadline: text } : {}),
    ...(note !== undefined ? { deadlineNote: note } : {}),
    ...(verified?.on ? { checkedOn: verified.on } : {}),
    ...(verified?.level === "check"
      ? { kind: "prompt" as const }
      : verified?.level
        ? { verificationLevel: verified.level }
        : {}),
    ...(issuer ? { issuerLevel: issuer } : {}),
    feeDetail: feeOf(fee),
    penalty: penaltyOf(penalty),
  } as LocalItem;
}

/** Completes the items of a state's duty, employer or industry file; ids start with the state code. */
export function items(code: string, raw: unknown, registry: SourceRegistry): LocalItem[] {
  return (raw as StoredItem[]).map((s) => item(code.toLowerCase(), registry, s));
}

/** Completes the entries of a stored city or county file with the state named by the file, text, sources and items. */
export function places<T extends LocalJurisdiction | CountyJurisdiction>(
  code: string,
  raw: unknown,
  registry: SourceRegistry,
): T[] {
  return (raw as StoredPlace[]).map((e) => {
    const { name, idPrefix, items: list, verified, sources, note, counties, ...rest } = e;
    return {
      state: code,
      ...(counties ? { city: name, counties } : { county: name }),
      ...rest,
      ...(verified ? { checkedOn: verified.on } : {}),
      ...(sources ? { sourceUrl: sources.map((s) => sourceOf(registry, s, `${code} ${name}`)) } : {}),
      ...(note !== undefined ? { note: textOf(note) } : {}),
      items: (list ?? []).map((s) => item(idPrefix ?? "", registry, s, name, counties ? undefined : code)),
    } as unknown as T;
  });
}

export type { Condition };
