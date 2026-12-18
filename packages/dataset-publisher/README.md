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
machine or CI runner. The remaining adapters use native HTTPS requests with no runtime npm dependencies.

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

Use `platforms: "all"` and configure all nine targets to publish everywhere. The default invocation is a dry run:
it validates and reads only the explicitly listed local files, checks that target configuration objects exist, and
never invokes subprocesses or HTTP. It does not verify credentials or remote validation rules. Results are
`planned`, `published`, `submitted` (accepted or processing, not independently verified as publicly visible), or
`failed`. An error on one platform does not prevent the other platforms from running.

## Configuration

Create accounts and API credentials through the provider first. Use environment secrets in CI rather than committing
credentials. Set up the proper public repository, account, metadata, category and license before a live publication.

| Target        | Options                                                                                                                      | Version/update strategy                                                                                                                                                                                               |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hugging Face  | `token`, `repo` (owner/name), optional `license`                                                                             | Set `existing: true` to upload to an existing public dataset.                                                                                                                                                         |
| Kaggle        | `username`, `key` (legacy API key), `repo`, Kaggle `license` ID                                                              | Set `existing: true` to create a new version of an existing public dataset.                                                                                                                                           |
| Zenodo        | `token`, optional `sandbox`, license ID, `previousId` or `draftId`                                                           | `previousId` opens a new version; `draftId` resumes a target draft. Previous files not replaced by name may remain.                                                                                                   |
| Figshare      | `token`, `licenseId`, `categoryIds`, optional `draftId`                                                                      | New record by default; supply an existing draft to complete it.                                                                                                                                                       |
| Dataverse     | `token`, `collection`, `contactEmail`, `subject`, `licenseName`, `licenseUri`, optional `server`, `datasetId`, `versionType` | `datasetId` adds files and publishes a new major/minor version; existing same-name files may need manual replacement.                                                                                                 |
| Mendeley Data | user OAuth `token`, `licenseId`, `categoryIds`, optional `draftId`                                                           | Supply an existing editable draft for updates. Client registration and moderation may apply.                                                                                                                          |
| OSF           | `token`, optional `projectId`, `publishExistingPrivate`, `replaceExistingFiles`                                              | Creates a private project, uploads files, then makes it public. Existing projects must be dedicated to the dataset. Replacement is opt-in; existing private projects are never made public without explicit approval. |
| OpenML        | `apiKey`, stable `name` slug, optional `file`, `defaultTarget`, `sandbox`                                                    | Publishes one ARFF file from the explicit dataset list as a new processed dataset version. Use the same name and new version label.                                                                                   |
| DagsHub       | `token`, existing public `repo`, optional `branch`, `replaceExistingFiles`                                                   | Commits data and generated README to a public repository. Replacement requires explicit opt-in and uses the current branch SHA as a write lease.                                                                      |

The callers retain control of remote identifiers and can persist them via `onCheckpoint` immediately after draft
creation. Do not blindly retry a failed create/publish request: inspect the saved draft ID and remote state first to
avoid duplicate records. This package does not automatically retry mutating requests or delete old files. Where a
platform does not expose a confirmed public URL immediately, `submitted` can have an absent URL. Check remote status
before announcing the dataset as live.

Each provider receives the source URL in its description or dataset card, and the original data files are never
changed. Ensure you have permission to redistribute the dataset, choose the correct license for that dataset, and
exclude private information. File names are flat, unique and explicit; generated card/metadata names are reserved.
Uploads are buffered in memory, so use modest-sized datasets. Only HTTPS endpoints are accepted.

### OpenML format and public-project safety

OpenML's v1 API accepts a single ARFF table and XML metadata. Include an ARFF file in `files` along with the CSV/JSON
exports when using `platforms: "all"`. Set `openml.file` to the remote filename if more than one ARFF is present. Only
the selected ARFF is uploaded to OpenML, while the other providers receive the full list. OpenML requires Basic Latin
metadata and a slug without spaces; it may process/validate the table asynchronously.

OSF creates a private project first and only changes the public flag after all uploads succeed. If resuming a private
project after a partial failure, explicitly set `publishExistingPrivate: true` **only after reviewing all project
contents**. Existing public projects are updated in place; `replaceExistingFiles: true` permits same-name file
replacement. DagsHub requires a dedicated, initialized public repository. Use `replaceExistingFiles: true` when its
README or data files already exist; Git-backed uploads are intended for modest-sized data. The OSF project and
DagsHub README describe the dataset license, but do not modify project-level license settings.

## API references

- [Hugging Face dataset CLI](https://huggingface.co/docs/datasets/share)
- [Kaggle CLI datasets](https://github.com/Kaggle/kaggle-cli/blob/main/docs/datasets.md)
- [Zenodo deposit API](https://developers.zenodo.org/)
- [Figshare API v2](https://docs.figshare.com/v2/)
- [Dataverse native API](https://guides.dataverse.org/en/latest/api/native-api.html)
- [Mendeley Data API](https://data.mendeley.com/api/docs/) and [draft dataset operations](https://dev.mendeley.com/methods/)
- [OSF API v2](https://developer.osf.io/) and [Waterbutler file operations](https://github.com/CenterForOpenScience/waterbutler/blob/develop/docs/api.rst)
- [OpenML data upload metadata](https://docs.openml.org/contributing/clients/metadata_definition/)
- [DagsHub API](https://dagshub.com/docs/api/)

## Verification

Tests use simulated repository responses and injected CLI runners. Authenticated end-to-end publishing has not been
performed. Validate against sandbox or throwaway public records before enabling automation; Mendeley in particular
requires a registered OAuth client and its migrated API must be confirmed with real credentials. This is an initial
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
excluded. The catalog does not claim that every rule applies to every business. Public metadata attributes the dataset to BusinessObligations. Where a provider only allows split contributor
names, the brand is represented as Business / Obligations; account-level public authorship is controlled by each provider
and needs verification. The original
project data is MIT-licensed per the repository NOTICE. The CSV, equivalent ARFF, and license are packaged together;
OpenML accepts only the ARFF (including the license in comments). No provider-specific filtering is performed.

### One-time setup

1. Create public destinations under the BusinessObligations brand where supported. The Hugging Face repository is
   `BusinessObligations/california-business-obligations`; use a fine-grained token scoped to that repository and
   set `existing: true`. Create a dedicated public DagsHub repository, plus accounts and API credentials for the
   remaining archives. Confirm the licenses are compatible with the MIT license.
2. In GitHub Actions, use the `dataset-publishing` environment restricted to the `main` branch. Add one encrypted
   JSON target secret per provider. Individual target secrets take precedence over any legacy
   `DATASET_TARGETS_JSON` map, and unconfigured providers are reported as skipped so rollout can be incremental.
   The nine supported secrets and example values are:

   | Environment secret                | JSON value (placeholders only)                                                                                                                                                         |
   | --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | `DATASET_HUGGINGFACE_TARGET_JSON` | `{"repo":"BusinessObligations/california-business-obligations","token":"TOKEN","license":"mit","existing":true}`                                                                       |
   | `DATASET_KAGGLE_TARGET_JSON`      | `{"repo":"OWNER/california-business-obligations","username":"OWNER","key":"KEY","license":"other"}`                                                                                    |
   | `DATASET_ZENODO_TARGET_JSON`      | `{"token":"TOKEN","license":"mit"}`                                                                                                                                                    |
   | `DATASET_FIGSHARE_TARGET_JSON`    | `{"token":"TOKEN","licenseId":0,"categoryIds":[0]}`                                                                                                                                    |
   | `DATASET_DATAVERSE_TARGET_JSON`   | `{"token":"TOKEN","collection":"COLLECTION","contactEmail":"ACCOUNT_EMAIL","subject":"Business and Management","licenseUri":"https://opensource.org/license/mit","licenseName":"MIT"}` |
   | `DATASET_MENDELEY_TARGET_JSON`    | `{"token":"OAUTH_ACCESS_TOKEN","licenseId":"LICENSE_ID","categoryIds":["CATEGORY_ID"]}`                                                                                                |
   | `DATASET_OSF_TARGET_JSON`         | `{"token":"TOKEN"}`                                                                                                                                                                    |
   | `DATASET_OPENML_TARGET_JSON`      | `{"apiKey":"KEY","name":"california_business_obligations"}`                                                                                                                            |
   | `DATASET_DAGSHUB_TARGET_JSON`     | `{"repo":"OWNER/california-business-obligations","token":"TOKEN","replaceExistingFiles":true}`                                                                                         |

   Never commit credential values. GitHub is not a dataset publisher and no personal GitHub token or separate
   dataset repository is required. The workflow uses its short-lived GitHub Actions token only for metadata checkpoints.

   For existing public HF/Kaggle datasets set `existing: true`. Mendeley may require refreshing/rotating its OAuth
   access token. Check supported license choices and obtain valid numeric Figshare and string Mendeley IDs before use.

3. Run **Publish California dataset** manually on main with an already published version and `execute=false` to check
   the generated artifact, then set repository variable `DATASET_PUBLISHING_ENABLED=true` to enable automatic uploads.
   Run with `execute=true` for the first publication. Without the variable, npm releases still generate the downloadable
   export and no credentials or external provider requests are needed.

### Versions, retries, and operational behavior

Each npm release uses the npm version label. The workflow retains its CSV hash and per-provider status/ID
in `california-publisher-state.json` on the source repository's dedicated `dataset-publishing-state` branch,
using GitHub's content SHA for guarded writes. It creates the branch on the first live run and never uploads
dataset files to GitHub. If migrating an existing legacy state file, copy and review it before enabling live publication. Do not edit it during a run.
Successful or accepted providers are skipped when rerunning a version. HF, Kaggle, Zenodo, OSF and DagsHub use
existing records when possible; Figshare, Dataverse and Mendeley create separate versioned snapshots by default.
OpenML submits a new version of the same dataset name. Archive APIs may retain older files or require moderation;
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
