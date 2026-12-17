import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

// Export the expanded, published core package, not the compressed source templates.
// Keep structured fields as JSON cells; absence is an empty / missing value, not zero.
export const columns = [
  "state",
  "jurisdiction_type",
  "jurisdiction",
  "counties_json",
  "rule_id",
  "title",
  "category",
  "obligation_type",
  "authority",
  "issuer_level",
  "description",
  "applies_when_json",
  "requires_unincorporated_location",
  "frequency",
  "rrule",
  "anchor",
  "opens_json",
  "deadline",
  "deadline_note",
  "fee_json",
  "penalty_json",
  "processing_json",
  "form_id",
  "supersedes_json",
  "official_source_urls_json",
  "verified_on",
  "verification_level",
  "jurisdiction_verified_on",
];

const cell = (value) =>
  value === undefined || value === null
    ? ""
    : typeof value === "object"
      ? JSON.stringify(value)
      : String(value);

export function californiaRows(data) {
  const rows = [];
  const ids = new Set();
  for (const [kind, places] of [
    ["city", data.cities],
    ["county", data.counties],
  ]) {
    if (!Array.isArray(places) || !places.length) {
      throw new Error("Missing California jurisdiction data");
    }
    for (const place of places) {
      if (place.state !== "CA" || !place[kind]) {
        throw new Error("Unexpected jurisdiction in California data");
      }
      for (const item of place.items) {
        const key = JSON.stringify([kind, place[kind], item.id]);
        if (
          !item.id ||
          ids.has(key) ||
          !item.title ||
          !item.url?.length ||
          item.url.some((url) => !/^https?:\/\//i.test(url))
        ) {
          throw new Error("Missing/duplicate obligation or official source in California data: " + key);
        }
        ids.add(key);
        rows.push(
          [
            "CA",
            kind,
            place[kind],
            kind === "city" ? place.counties : [place.county],
            item.id,
            item.title,
            item.category,
            item.obligationType,
            item.authority,
            item.issuerLevel ?? kind,
            item.description,
            item.appliesWhen,
            item.requiresUnincorporatedLocation,
            item.frequency,
            item.rrule,
            item.anchor,
            item.opens,
            item.deadline,
            item.deadlineNote,
            item.feeDetail,
            item.penalty,
            item.processing ?? item.processingTime,
            item.formId,
            item.supersedes,
            item.url,
            item.checkedOn,
            item.kind === "prompt"
              ? "check"
              : (item.verificationLevel ?? (item.checkedOn ? "confirmed" : "not_recorded")),
            place.checkedOn,
          ].map(cell),
        );
      }
    }
  }
  if (!rows.length) {
    throw new Error("California dataset is empty");
  }
  return rows.sort((a, b) => {
    const x = JSON.stringify(a.slice(1, 5));
    const y = JSON.stringify(b.slice(1, 5));
    return x < y ? -1 : x > y ? 1 : 0;
  });
}

export function serializeRows(rows, license = "") {
  const csvCell = (v) => '"' + v.replaceAll('"', '""') + '"';
  const arffCell = (v) =>
    v === ""
      ? "?"
      : "'" +
        v
          .replaceAll("\\", "\\\\")
          .replaceAll("'", "\\'")
          .replaceAll("\r", "\\r")
          .replaceAll("\n", "\\n")
          .replaceAll("\t", "\\t") +
        "'";
  return {
    csv: [columns, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n",
    arff: [
      "% Original project data: Copyright (c) 2026 Alisa Belousova; MIT License.",
      "% https://github.com/Alisa007/business-obligations/blob/main/LICENSE",
      "% Source: https://businessobligations.com/",
      ...license.split(/\r?\n/).map((line) => "% " + line),
      "@RELATION california_business_obligations",
      ...columns.map((name) => "@ATTRIBUTE " + name + " STRING"),
      "@DATA",
      ...rows.map((row) => row.map(arffCell).join(",")),
      "",
    ].join("\n"),
  };
}

export async function exportCalifornia(data, directory, version, licensePath) {
  const rows = californiaRows(data);
  const license = await readFile(licensePath, "utf8");
  const { csv, arff } = serializeRows(rows, license);
  await mkdir(directory, { recursive: true });
  const files = [
    "california-business-obligations.csv",
    "california-business-obligations.arff",
    "DATASET-LICENSE.txt",
  ];
  await Promise.all([csv, arff, license].map((content, i) => writeFile(join(directory, files[i]), content)));
  const hash = createHash("sha256").update(csv).digest("hex");
  const jurisdictions = new Set(rows.map((row) => JSON.stringify(row.slice(1, 3)))).size;
  return {
    dataset: {
      title: "California Local Business Compliance Requirements",
      description:
        "One row per catalogued California city or county business obligation, including licenses, permits, filings, taxes and other local requirements. Contains applicability conditions, fees, penalties, schedules, and official source URLs with recorded verification dates and levels. Derived from the business-obligations npm release " +
        version +
        ". Coverage is not exhaustive; prompts and partially verified records are retained and are not definitive legal advice. Empty cells indicate missing values; structured fields contain JSON. CSV and ARFF encode the same rows; ARFF uses string attributes and missing values. Original project data is MIT licensed; third-party material retains its own terms. CSV SHA-256: " +
        hash +
        ".",
      sourceUrl: "https://businessobligations.com/",
      version,
      license: "MIT",
      creators: [{ givenName: "Alisa", familyName: "Belousova" }],
      keywords: ["California", "business licenses", "permits", "compliance", "local government", "open data"],
      files: files.map((name) => ({ path: join(directory, name), name })),
    },
    hash,
    rows: rows.length,
    jurisdictions,
  };
}
