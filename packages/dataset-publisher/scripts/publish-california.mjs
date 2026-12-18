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

// Retrying a reviewed failure for the same version must reuse its existing Zenodo draft.
export function recoveryTarget(platform, config, existing, previous) {
  const target = { ...config };
  if (platform === "huggingface" || platform === "kaggle") {
    target.existing = target.existing || accepted(previous);
  }
  if (platform === "zenodo" && !target.draftId) {
    if (["failed", "attempting"].includes(existing?.status) && /^\d+$/.test(existing.id ?? "")) {
      target.draftId = existing.id;
    } else if (accepted(previous)) {
      target.previousId = previous.id;
    }
  }
  return target;
}

// Only emit generated diagnostic categories and known host/status strings; never arbitrary provider responses.
function safeDiagnostic(message) {
  const cli =
    /^(?:hf|kaggle) failed \((?:unknown command error|phone verification required|HTTP 401 authentication rejected|HTTP 403 permission denied|HTTP 400 invalid request|HTTP 429 rate limited|unsupported CLI option|CLI dependency unavailable|authentication rejected|command exited unsuccessfully)\)$/;
  const http =
    /^(?:(?:GET|POST|PUT|DELETE) (?:sandbox\.)?zenodo\.org|Upload to (?:sandbox\.)?zenodo\.org) (?:returned HTTP [1-5]\d\d|failed)$/;
  return cli.test(message ?? "") || http.test(message ?? "")
    ? message
    : "Provider call failed; inspect the remote record";
}

// Keep a durable, metadata-only checkpoint on a dedicated source-repository branch.
// Use the workflow's short-lived GitHub token; GitHub is not a dataset publication destination.
// Only version, hash, platform status and public link/remote ID are persisted; never credentials or API errors.
export async function stateStore(sourceRepo, token, startSha, fetchImpl = fetch) {
  if (!/^[\w.-]+\/[\w.-]+$/.test(sourceRepo ?? "") || !token || !/^[a-f0-9]{40}$/.test(startSha ?? "")) {
    throw new Error("Dataset checkpoints require GITHUB_REPOSITORY, GITHUB_TOKEN and GITHUB_SHA");
  }
  const branch = "dataset-publishing-state";
  const base = "https://api.github.com/repos/" + sourceRepo;
  const headers = {
    Authorization: "Bearer " + token,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  const request = async (url, init = {}, missing = false) => {
    const response = await fetchImpl(url, {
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
  const ref = await request(base + "/git/ref/heads/" + branch, {}, true);
  if (!ref) {
    await request(base + "/git/refs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ref: "refs/heads/" + branch, sha: startSha }),
    });
  }
  const url = base + "/contents/california-publisher-state.json";
  const entry = await request(url + "?ref=" + encodeURIComponent(branch), {}, true);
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
          branch,
          message: "chore: checkpoint California dataset publication",
          content: Buffer.from(JSON.stringify(state, null, 2) + "\n").toString("base64"),
          ...(sha ? { sha } : {}),
        }),
      });
      sha = result.content.sha;
    },
  };
}

export function targetsFromEnv(env = process.env) {
  const targets = {};
  try {
    if (env.DATASET_TARGETS_JSON) {
      const legacy = JSON.parse(env.DATASET_TARGETS_JSON);
      if (!legacy || typeof legacy !== "object" || Array.isArray(legacy)) {
        throw new Error();
      }
      // Preserve compatibility with existing configuration while ignoring removed providers.
      for (const platform of platforms) {
        if (legacy[platform]) {
          targets[platform] = legacy[platform];
        }
      }
    }
    for (const platform of platforms) {
      const value = env["DATASET_" + platform.toUpperCase() + "_TARGET_JSON"];
      if (value) {
        targets[platform] = JSON.parse(value);
      }
    }
  } catch {
    throw new Error("Invalid dataset provider JSON configuration");
  }
  if (!Object.keys(targets).length) {
    throw new Error("Configure at least one dataset provider environment secret");
  }
  const requiredFields = {
    huggingface: ["token", "repo"],
    kaggle: ["repo", "license"],
    zenodo: ["token"],
  };
  for (const platform of platforms) {
    if (!(platform in targets)) {
      continue;
    }
    const target = targets[platform];
    const fields =
      platform === "kaggle"
        ? [
            ...requiredFields[platform],
            ...(target && typeof target === "object" && "token" in target ? ["token"] : ["username", "key"]),
          ]
        : requiredFields[platform];
    if (
      !target ||
      typeof target !== "object" ||
      Array.isArray(target) ||
      fields.some((field) => typeof target[field] !== "string" || !target[field].trim()) ||
      target.sandbox
    ) {
      throw new Error("Missing production target configuration for " + platform);
    }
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
  delete process.env.DATASET_HUGGINGFACE_TARGET_JSON;
  delete process.env.DATASET_KAGGLE_TARGET_JSON;
  delete process.env.DATASET_ZENODO_TARGET_JSON;
  const checkpointToken = process.env.GITHUB_TOKEN;
  delete process.env.GITHUB_TOKEN;
  const { state, save } = await stateStore(
    process.env.GITHUB_REPOSITORY,
    checkpointToken,
    process.env.GITHUB_SHA,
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
    if (!targets[platform]) {
      summary.push("| " + platform + " | not configured | | |");
      continue;
    }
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
      record.results[platform] = { status: "attempting", ...(existing?.id ? { id: existing.id } : {}) };
      await save();
      const target = recoveryTarget(platform, targets[platform], existing, previous);
      // Each provider receives identical input files.
      const [publication] = await publishDataset(snapshot.dataset, {
        platforms: [platform],
        targets: { [platform]: target },
        execute: true,
      });
      if (publication.status === "failed") {
        console.error(platform + ": " + safeDiagnostic(publication.error));
      }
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

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => {
    // Adapter errors are sanitized; don't print arbitrary response bodies or environment secrets.
    console.error(error instanceof Error ? error.message : "Dataset publication failed");
    process.exitCode = 1;
  });
}
