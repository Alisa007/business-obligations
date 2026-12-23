// Research-only entry point, also usable through the local coverage bot's existing script allowance.
// The Python standard-library helper never writes downloaded documents to disk.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("../../../scripts/research/sources.py", import.meta.url));
const result = spawnSync("python3", ["-B", script, ...process.argv.slice(2)], { stdio: "inherit" });
if (result.error) {
  console.error("Source research requires Python 3.9+:", result.error.message);
}
process.exitCode = result.status ?? 1;
