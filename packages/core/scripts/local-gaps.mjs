// Lists, per obligation type, the places of a state with nothing confirmed. Usage: node scripts/local-gaps.mjs CA
import { readFileSync } from "node:fs";
import { expandPlace } from "./templates.mjs";

const state = process.argv[2] ?? "CA";
const KINDS = {
  cities: ["business_license", "building_permit", "encroachment_permit", "home_occupation"],
  counties: ["property_tax_return", "building_permit", "zoning", "fire_permit", "food_permit", "air_permit"],
};
for (const [kind, types] of Object.entries(KINDS)) {
  const entries = JSON.parse(
    readFileSync(new URL(`../data/${kind}/${state}.json`, import.meta.url), "utf8"),
  ).map(expandPlace);
  for (const type of types) {
    const unconfirmed = [];
    const missing = [];
    for (const e of entries) {
      const levels = (e.items ?? []).filter((i) => i.obligationType === type).map((i) => i.verified?.level);
      if (levels.includes(undefined) || e.notRequired?.includes(type)) {
        continue;
      }
      (levels.length ? unconfirmed : missing).push(e.name);
    }
    console.log(`\n${kind} ${type}: ${unconfirmed.length} unconfirmed, ${missing.length} not researched`);
    if (process.argv.includes("--names")) {
      console.log({ unconfirmed, missing });
    }
  }
}
