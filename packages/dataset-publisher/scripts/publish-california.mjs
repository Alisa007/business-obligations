import { readFile, writeFile, appendFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { platforms, publishDataset } from "../dist/index.js";
import { exportCalifornia } from "./california-export.mjs";

const versionPattern = /^\d+\.\d+\.\d+$/;
const compare = (a, b) => {
  const x = a.split(".").map(Number);
  const y = b.split(".").map(Number);
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
};
const accepted = (result) => result?.status === "published" || result?.status === "submitted";

// Keep a durable checkpoint outside CI's expiring artifacts, in the dedicated public dataset repository.
// Only version, hash, platform status and public link/remote ID are persisted; never credentials or API errors.
async function stateStore(target, sourceRepo) {
  if (!/^[\w.-]+\/[\w.-]+$/.test(target.repo) || target.repo.toLowerCase() === sourceRepo.toLowerCase()) {
    throw new Error("Configure a separate public GitHub dataset repository");
  }
  const base = "https://api.github.com/repos/" + target.repo;
  const headers = {
    Authorization: "Bearer " + target.token,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  const request = async (url, init = {}, missing = false) => {
    const response = await fetch(url, {
      ...init,
      headers: { ...headers, ...init.headers },
      redirect: "error",
      signal: AbortSignal.timeout(30_000),
    });
    if (missing && response.status === 404) {
      return null;
    }
    if (!response.ok) {
      throw new Error("Dataset checkpoint GitHub API returned HTTP " + response.status);
    }
    return response.json();
  };
  const repo = await request(base);
  if (repo.private || !repo.default_branch) {
    throw new Error("Dataset GitHub repo must be public and initialized");
  }
  const url = base + "/contents/california-publisher-state.json";
  const entry = await request(url + "?ref=" + encodeURIComponent(repo.default_branch), {}, true);
  let sha = entry?.sha;
  const state = entry
    ? JSON.parse(Buffer.from(entry.content, "base64").toString("utf8"))
    : { schema: 1, versions: {} };
  if (
    state.schema !== 1 ||
    !state.versions ||
    Object.keys(state.versions).some((v) => !versionPattern.test(v))
  ) {
    throw new Error("Invalid dataset checkpoint state");
  }
  return {
    state,
    save: async () => {
      const result = await request(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          branch: repo.default_branch,
          message: "chore: checkpoint California dataset publication",
          content: Buffer.from(JSON.stringify(state, null, 2) + "\n").toString("base64"),
          ...(sha ? { sha } : {}),
        }),
      });
      sha = result.content.sha;
    },
  };
}

function targetsFromEnv() {
  let targets;
  try {
    targets = JSON.parse(process.env.DATASET_TARGETS_JSON ?? "");
  } catch {
    throw new Error("Configure DATASET_TARGETS_JSON with all ten provider targets");
  }
  const requiredFields = {
    huggingface: ["token", "repo"],
    kaggle: ["username", "key", "repo", "license"],
    github: ["token", "repo"],
    zenodo: ["token"],
    figshare: ["token"],
    dataverse: ["token", "collection", "contactEmail", "subject", "licenseUri", "licenseName"],
    mendeley: ["token", "licenseId"],
    osf: ["token"],
    openml: ["apiKey", "name"],
    dagshub: ["token", "repo"],
  };
  for (const platform of platforms) {
    const target = targets?.[platform];
    if (
      !target ||
      requiredFields[platform].some((field) => typeof target[field] !== "string" || !target[field].trim()) ||
      target.sandbox
    ) {
      throw new Error("Missing production target configuration for " + platform);
    }
  }
  if (
    !Number.isSafeInteger(targets.figshare.licenseId) ||
    targets.figshare.licenseId <= 0 ||
    !Array.isArray(targets.figshare.categoryIds) ||
    !targets.figshare.categoryIds.length ||
    !Array.isArray(targets.mendeley.categoryIds) ||
    !targets.mendeley.categoryIds.length
  ) {
    throw new Error("Configure Figshare and Mendeley license/category identifiers");
  }
  // Fixed publication identifiers must not be accidentally reused for every npm version.
  if (targets.github.tag) {
    throw new Error("GitHub release tag is derived from the npm version");
  }
  return targets;
}

async function main() {
  const [version, installedPackage, output] = process.argv.slice(2);
  if (!versionPattern.test(version ?? "") || !installedPackage || !output) {
    throw new Error("Usage: publish-california.mjs VERSION INSTALLED_CORE_DIR OUTPUT_DIR");
  }
  const pkg = JSON.parse(await readFile(join(installedPackage, "package.json"), "utf8"));
  if (pkg.name !== "business-obligations" || pkg.version !== version) {
    throw new Error("Installed npm release does not match requested version");
  }
  const { default: data } = await import(pathToFileURL(resolve(installedPackage, "dist/local/CA.js")).href);
  const snapshot = await exportCalifornia(data, output, version, join(installedPackage, "LICENSE"));
  const summary = [
    "## California dataset v" + version,
    "",
    snapshot.rows + " obligations across " + snapshot.jurisdictions + " jurisdictions",
    "",
    "CSV SHA-256: `" + snapshot.hash + "`",
    "",
  ];
  const report = async () => {
    await writeFile(join(output, "publication-report.md"), summary.join("\n") + "\n");
    if (process.env.GITHUB_STEP_SUMMARY) {
      await appendFile(process.env.GITHUB_STEP_SUMMARY, summary.join("\n") + "\n");
    }
  };
  if (process.env.DATASET_EXECUTE !== "true") {
    summary.push("Export only; no provider requests made.");
    await report();
    return;
  }
  const targets = targetsFromEnv();
  // Subprocesses receive only the credentials assigned to their own adapter.
  delete process.env.DATASET_TARGETS_JSON;
  const { state, save } = await stateStore(
    targets.github,
    process.env.GITHUB_REPOSITORY ?? "Alisa007/business-obligations",
  );
  const versions = Object.keys(state.versions).sort(compare);
  if (versions.length && compare(version, versions.at(-1)) < 0) {
    throw new Error("Refusing to overwrite newer dataset versions; retry the latest version");
  }
  const record = (state.versions[version] ??= { hash: snapshot.hash, results: {} });
  if (record.hash !== snapshot.hash) {
    throw new Error("Dataset bytes differ from the earlier attempt for this npm version");
  }
  summary.push(
    "| Provider | Result | Remote ID | Public link or submitted record |",
    "| --- | --- | --- | --- |",
  );
  let incomplete = false;
  for (const platform of platforms) {
    const existing = record.results[platform];
    const history = versions
      .filter((v) => v !== version)
      .reverse()
      .map((v) => state.versions[v].results[platform])
      .filter(Boolean);
    const previous = history.find(accepted);
    let result = existing;
    if (!accepted(existing)) {
      const uncertain = existing || (history[0] && !accepted(history[0]));
      if (uncertain && process.env.DATASET_RETRY_FAILED !== "true") {
        incomplete = true;
        summary.push("| " + platform + " | needs remote review before retry | | |");
        continue;
      }
      // Record intent BEFORE the mutating call, so a terminated runner cannot blindly duplicate a record on retry.
      record.results[platform] = { status: "attempting" };
      await save();
      const target = { ...targets[platform] };
      if (platform === "github") {
        target.tag = "v" + version;
      }
      if (platform === "huggingface" || platform === "kaggle") {
        target.existing = target.existing || accepted(previous);
      }
      if (platform === "zenodo" && accepted(previous) && !target.draftId) {
        target.previousId = previous.id;
      }
      if (platform === "osf" && accepted(previous)) {
        target.projectId = previous.id;
        target.replaceExistingFiles = true;
      }
      if (platform === "dagshub" && accepted(previous)) {
        target.replaceExistingFiles = true;
      }
      // Each provider receives identical input paths; OpenML's API selects the equivalent ARFF.
      const [publication] = await publishDataset(snapshot.dataset, {
        platforms: [platform],
        targets: { [platform]: target },
        execute: true,
      });
      let publicUrl;
      if (accepted(publication) && publication.url) {
        try {
          const url = new URL(publication.url);
          if (url.protocol === "https:" && !url.username && !url.password && !url.search && !url.hash) {
            publicUrl = url.href;
          }
        } catch {
          // IDs remain available for locating the record; do not store malformed URLs.
        }
      }
      result = {
        status: publication.status,
        ...(publication.id ? { id: publication.id } : {}),
        ...(publicUrl ? { url: publicUrl } : {}),
      };
      record.results[platform] = result;
      await save();
    }
    incomplete ||= !accepted(result);
    summary.push(
      "| " +
        platform +
        " | " +
        result.status +
        " | " +
        (result.id ?? "").replaceAll("|", "\\|") +
        " | " +
        (result.url ?? "") +
        " |",
    );
  }
  await report();
  if (incomplete) {
    throw new Error(
      "Dataset publication incomplete; inspect checkpoints and remote provider state before retry",
    );
  }
}

main().catch((error) => {
  // Adapter errors are sanitized; don't print arbitrary response bodies or environment secrets.
  console.error(error instanceof Error ? error.message : "Dataset publication failed");
  process.exitCode = 1;
});
