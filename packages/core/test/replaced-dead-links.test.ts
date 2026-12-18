import { readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";

const registries = ["data/sources", "data/state-sources"]
  .flatMap((dir) => readdirSync(dir).map((file) => readFileSync(`${dir}/${file}`, "utf8")))
  .join("\n");

it.each([
  "ci.seaside.ca.us/DocumentCenter/View/11185",
  "sananselmo.gov/CivicSend",
  "burbankca.gov/documents/173607/474800",
  "tdc.baycoclerk.com",
  "greenecountyassessor.org/smartfile",
  "patersonnj.gov/department/division.php",
])("no longer lists the address %s that stopped loading", (dead) => {
  expect(registries).not.toContain(dead);
});
