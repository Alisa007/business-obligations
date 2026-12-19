import assert from "node:assert/strict";
import test from "node:test";
import { parquetReadObjects } from "hyparquet";
import { columns, californiaRows, serializeRows, serializeParquet } from "../scripts/california-export.mjs";

const item = {
  id: "oakland.business-license",
  title: "Business license",
  category: "license",
  description: 'A "quoted" description, with a line\nO\'Brien',
  url: ["https://www.oaklandca.gov/business"],
  checkedOn: "2026-12-01",
  feeDetail: { basis: "unknown" },
  penalty: { basis: "free" },
  verificationLevel: "page_only",
  appliesWhen: { field: "activities", op: "in", value: ["internal-applicability-sentinel"] },
  rrule: "FREQ=YEARLY;BYMONTH=3",
  anchor: "internal-anchor-sentinel",
  opens: { internal: "internal-opens-sentinel" },
  deadlineNote: "internal-deadline-note-sentinel",
  formId: "internal-form-id-sentinel",
  supersedes: ["internal-supersedes-sentinel"],
  frequency: "once",
  deadline: "Before opening",
  processingTime: "14 business days",
};
const data = {
  cities: [{ state: "CA", city: "Oakland", counties: ["Alameda"], checkedOn: "2026-11-30", items: [item] }],
  counties: [
    {
      state: "CA",
      county: "Alameda",
      items: [{ ...item, id: "alameda.permit", kind: "prompt", requiresUnincorporatedLocation: true }],
    },
  ],
};
test("exports California local rules without inferring missing fees or applying county rules statewide", () => {
  const rows = californiaRows(data);
  assert.equal(rows.length, 2);
  assert.ok(rows.every((row) => row.length === columns.length && row[0] === "CA"));
  const [city, county] = rows.map((row) => Object.fromEntries(columns.map((name, i) => [name, row[i]])));
  assert.equal(city.jurisdiction, "Oakland");
  assert.equal(city.verification_level, "page_only");
  assert.equal(city.fee_json, '{"basis":"unknown"}');
  assert.equal(city.requires_unincorporated_location, "");
  assert.equal(county.requires_unincorporated_location, "true");
  assert.equal(county.verification_level, "check");
  assert.equal(city.official_source_urls_json, JSON.stringify(item.url));
  assert.equal(city.frequency, "once");
  assert.equal(city.deadline, "Before opening");
  assert.equal(city.processing_json, "14 business days");
  assert.equal(city.verified_on, item.checkedOn);
});
test("publishes only the approved 20 catalog fields, omitting internal rules and calendar logic", () => {
  assert.deepEqual(columns, [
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
    "requires_unincorporated_location",
    "frequency",
    "deadline",
    "fee_json",
    "penalty_json",
    "processing_json",
    "official_source_urls_json",
    "verified_on",
    "verification_level",
  ]);
  const { csv, arff } = serializeRows(californiaRows(data));
  for (const output of [csv, arff]) {
    assert.doesNotMatch(output, /internal-.*-sentinel|FREQ=YEARLY;BYMONTH=3|2026-11-30/);
    assert.ok(output.includes("Before opening"));
    assert.ok(output.includes("2026-12-01"));
  }
});
test("rejects non-California data and missing/duplicate sources", () => {
  assert.throws(
    () => californiaRows({ ...data, cities: [{ ...data.cities[0], state: "NV" }] }),
    /Unexpected jurisdiction/,
  );
  assert.throws(
    () => californiaRows({ ...data, cities: [{ ...data.cities[0], items: [item, item] }] }),
    /duplicate obligation/,
  );
  assert.throws(
    () => californiaRows({ ...data, cities: [{ ...data.cities[0], items: [{ ...item, url: [] }] }] }),
    /official source/,
  );
});
test("CSV and ARFF serialize the same deterministic row table, preserving punctuation, newlines and missing fields", () => {
  const rows = californiaRows(data);
  const { csv, arff } = serializeRows(rows);
  assert.ok(csv.includes('"A ""quoted"" description, with a line\nO\'Brien"'));
  assert.ok(arff.includes("'A \"quoted\" description, with a line\\nO\\'Brien'"));
  assert.equal(arff.split("@DATA\n")[1].trim().split("\n").length, rows.length);
  assert.equal(arff.match(/^@ATTRIBUTE /gm).length, columns.length);
  assert.deepEqual(serializeRows(californiaRows(data)), { csv, arff });
});
test("Parquet round-trips the same rows, storing empty cells as nulls", async () => {
  const rows = californiaRows(data);
  const bytes = serializeParquet(rows);
  const read = await parquetReadObjects({ file: bytes.buffer });
  assert.deepEqual(
    read,
    rows.map((row) => Object.fromEntries(columns.map((name, i) => [name, row[i] || null]))),
  );
  assert.deepEqual(serializeParquet(rows), bytes);
});
