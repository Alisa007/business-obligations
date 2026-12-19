# Dataset publisher

A server-side, typed Node.js wrapper for publishing the same explicitly selected dataset files to public
repositories. Use a single metadata object and a platform configuration; each destination produces an independent
result. No API credentials, network requests, or publishing side effects are needed for unit tests.

## Installation

From the monorepo root:

```sh
npm run build -w business-obligations-dataset-publisher
npm test -w business-obligations-dataset-publisher
```

Hugging Face and Kaggle use their official `hf` and `kaggle` command-line clients, which must be installed on the
machine or CI runner. The Zenodo adapter uses native HTTPS requests with no runtime npm dependencies.

## Usage

```ts
import { publishDataset } from "business-obligations-dataset-publisher";

const results = await publishDataset(
  {
    title: "US business licensing requirements",
    description: "Structured US regulatory obligations, checked against official sources.",
    sourceUrl: "https://businessobligations.com/datasets",
    version: "2026-12-17",
    license: "CC-BY-4.0",
    creators: [{ organizationName: "BusinessObligations", givenName: "Business", familyName: "Obligations" }],
    files: ["export/obligations.csv", "export/obligations.json"],
  },
  {
    platforms: ["huggingface", "zenodo"],
    targets: {
      huggingface: { repo: "my-organization/business-obligations", token: process.env.HF_TOKEN! },
      zenodo: { token: process.env.ZENODO_TOKEN!, sandbox: true },
    },
    // Explicitly set execute: true only when the filenames, license and destination are approved.
    execute: false,
    onCheckpoint: (platform, id) => console.log(platform, id),
  },
);

console.log(results);
if (results.some(({ status }) => status === "failed")) process.exitCode = 1;
```

Use `platforms: "all"` and configure all three targets to publish everywhere. The default invocation is a dry run:
it validates and reads only the explicitly listed local files, checks that target configuration objects exist, and
never invokes subprocesses or HTTP. It does not verify credentials or remote validation rules. Results are
`planned`, `published`, `submitted` (accepted or processing, not independently verified as publicly visible), or
`failed`. An error on one platform does not prevent the other platforms from running.

## Configuration

Create accounts and API credentials through the provider first. Use environment secrets in CI rather than committing
credentials. Set up the proper public repository, account, metadata, category and license before a live publication.

| Target       | Options                                                                           | Version/update strategy                                                                                             |
| ------------ | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Hugging Face | `token`, `repo` (owner/name), optional `license`                                  | Set `existing: true` to upload to an existing public dataset.                                                       |
| Kaggle       | `token` (recommended) or legacy `username` and `key`, `repo`, Kaggle `license` ID | Set `existing: true` to create a new version of an existing public dataset.                                         |
| Zenodo       | `token`, optional `sandbox`, license ID, `previousId` or `draftId`                | `previousId` opens a new version; `draftId` resumes a target draft. Previous files not replaced by name may remain. |

The callers retain control of remote identifiers and can persist them via `onCheckpoint` immediately after draft
creation. Do not blindly retry a failed create/publish request: inspect the saved draft ID and remote state first to
avoid duplicate records. This package does not automatically retry mutating requests or delete old files. Where a
platform does not expose a confirmed public URL immediately, `submitted` can have an absent URL. Check remote status
before announcing the dataset as live.

Each provider receives the source URL in its description or dataset card, and the original data files are never
changed. Ensure you have permission to redistribute the dataset, choose the correct license for that dataset, and
exclude private information. File names are flat, unique and explicit; generated card/metadata names are reserved.
Uploads are buffered in memory, so use modest-sized datasets. Only HTTPS endpoints are accepted.

## API references

- [Hugging Face dataset CLI](https://huggingface.co/docs/datasets/share)
- [Kaggle CLI datasets](https://github.com/Kaggle/kaggle-cli/blob/main/docs/datasets.md)
- [Zenodo deposit API](https://developers.zenodo.org/)

## Verification

Tests use simulated repository responses and injected CLI runners. Authenticated end-to-end publishing has not been
performed. Validate against sandbox or throwaway public records before enabling automation. This is an initial
integration package, not a guarantee that every repository will approve a dataset or pass SEO ranking credit.

## Automatic California publication on npm releases

The core release workflow calls **Publish California dataset** after a successful npm publish (or successful recovery
of an already published but untagged npm version). It installs that exact version from npm, expands its
`business-obligations/local/CA` data, and exports one row per catalogued city/county obligation, not one row per business.
The public research catalog has 20 fields: jurisdiction and county coverage, stable rule ID, title, category,
obligation type, issuing authority and level, description, unincorporated-area applicability, recorded frequency
and deadline text, fees, penalties and processing information, official sources, and individual verification
dates/levels. It deliberately omits internal applicability predicates, form and supersession IDs, recurrence rules,
calendar anchors/opening windows, additional deadline notes and jurisdiction-level verification dates. A missing
frequency or deadline is not proof that an obligation has no deadline. Consult the source website for personalized
requirements and schedules. Federal/state-level generated rules, ZIP data, and empty/unresearched jurisdictions are
excluded. The catalog does not claim that every rule applies to every business. Public metadata attributes the dataset to BusinessObligations; account-level public authorship is controlled by each provider
and needs verification. The original project data is MIT-licensed per the repository NOTICE. The CSV, equivalent ARFF and
Parquet files, and license are packaged together. Each provider receives the same files; no provider-specific filtering is performed.

### One-time setup

1. Create public destinations under the BusinessObligations brand where supported. The Hugging Face repository is
   `BusinessObligations/california-business-obligations`; use a fine-grained token scoped to that repository and
   set `existing: true`. Create the Kaggle destination and Zenodo account/API token. Confirm the licenses are compatible with MIT.
2. In GitHub Actions, use the `dataset-publishing` environment restricted to the `main` branch. Add one encrypted
   JSON target secret per provider. Individual target secrets take precedence over any legacy
   `DATASET_TARGETS_JSON` map, and unconfigured providers are reported as skipped so rollout can be incremental.
   The three supported secrets and example values are:

   | Environment secret                | JSON value (placeholders only)                                                                                   |
   | --------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
   | `DATASET_HUGGINGFACE_TARGET_JSON` | `{"repo":"BusinessObligations/california-business-obligations","token":"TOKEN","license":"mit","existing":true}` |
   | `DATASET_KAGGLE_TARGET_JSON`      | `{"repo":"alisa007/california-business-obligations","token":"API_TOKEN","license":"other"}`                      |
   | `DATASET_ZENODO_TARGET_JSON`      | `{"token":"TOKEN","license":"mit"}`                                                                              |

   Never commit credential values. GitHub is not a dataset publisher and no personal GitHub token or separate
   dataset repository is required. The workflow uses its short-lived GitHub Actions token only for metadata checkpoints.

   For existing public HF/Kaggle datasets set `existing: true`. Kaggle API tokens authenticate through
   `KAGGLE_API_TOKEN`; the legacy `username`/`key` pair remains supported.

3. Run **Publish California dataset** manually on main with an already published version and `execute=false` to check
   the generated artifact, then set repository variable `DATASET_PUBLISHING_ENABLED=true` to enable automatic uploads.
   Run with `execute=true` for the first publication. Without the variable, npm releases still generate the downloadable
   export and no credentials or external provider requests are needed.

### Versions, retries, and operational behavior

Each npm release uses the npm version label. The workflow retains its CSV hash and per-provider status/ID
in `california-publisher-state.json` on the source repository's dedicated `dataset-publishing-state` branch,
using GitHub's content SHA for guarded writes. It creates the branch on the first live run and never uploads
dataset files to GitHub. If migrating an existing legacy state file, copy and review it before enabling live publication. Do not edit it during a run.
Successful or accepted providers are skipped when rerunning a version. Hugging Face, Kaggle, and Zenodo use
existing records when possible. Archive APIs may retain older files or require moderation;
`submitted` does not mean verified public visibility. All data is identical at submission, although providers may
transform tabular files on ingestion.

A failed or interrupted upload is not blindly retried. Inspect the durable state and provider's actual draft or
public record, clean up or configure the appropriate existing/draft ID if needed, and dispatch the latest version
with `retry_failed=true`. If the record already succeeded remotely, reconcile its checkpoint instead of creating a
duplicate. Clear any one-time draft ID from the secret before the following release. Older versions cannot overwrite
the latest dataset. The workflow reports independent failures and preserves the generated files as a 30-day Actions
artifact; the npm package itself is already released, regardless of provider outcome. Credentials are used only
in the dataset job, not by the npm publishing job. Actual provider access, license compatibility and approval still
need to be verified with your accounts.
