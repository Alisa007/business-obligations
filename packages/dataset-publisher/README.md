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
    creators: [{ givenName: "Alisa", familyName: "Belousova" }],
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

Use `platforms: "all"` and configure all ten targets to publish everywhere. The default invocation is a dry run:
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
| GitHub        | `token`, public `repo`, optional `tag`                                                                                       | Each version creates a draft release, uploads assets and publishes it. Existing tags/releases are not overwritten automatically.                                                                                      |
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
- [GitHub releases](https://docs.github.com/en/rest/releases)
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
excluded. The catalog does not claim that every rule applies to every business. The original
project data is MIT-licensed per the repository NOTICE. The CSV, equivalent ARFF, and license are packaged together;
OpenML accepts only the ARFF (including the license in comments). No provider-specific filtering is performed.

### One-time setup

1. Create an initialized, dedicated public GitHub repository for the dataset and a fine-grained token with Contents
   write permission **only** there. Create the public Hugging Face/Kaggle destinations (or let the adapters create
   them), a dedicated public DagsHub repository, and register accounts/API credentials for each archive. Verify their
   chosen license options agree with the MIT license; do not assume a provider-specific license identifier.
2. In the source repository's GitHub Actions settings, create the environment `dataset-publishing` and add its
   secret `DATASET_TARGETS_JSON`. Use the following template with real credentials/IDs (never commit it). Category and
   license placeholders are illustrative and must be replaced with the corresponding account's valid values.

   ```json
   {
     "huggingface": { "repo": "OWNER/california-business-obligations", "token": "TOKEN", "license": "mit" },
     "kaggle": {
       "repo": "OWNER/california-business-obligations",
       "username": "OWNER",
       "key": "KEY",
       "license": "other"
     },
     "github": { "repo": "OWNER/california-business-obligations", "token": "TOKEN" },
     "zenodo": { "token": "TOKEN", "license": "mit" },
     "figshare": { "token": "TOKEN", "licenseId": 0, "categoryIds": [0] },
     "dataverse": {
       "token": "TOKEN",
       "collection": "COLLECTION",
       "contactEmail": "ACCOUNT_EMAIL",
       "subject": "Business and Management",
       "licenseUri": "https://opensource.org/license/mit",
       "licenseName": "MIT"
     },
     "mendeley": { "token": "OAUTH_ACCESS_TOKEN", "licenseId": "LICENSE_ID", "categoryIds": ["CATEGORY_ID"] },
     "osf": { "token": "TOKEN" },
     "openml": { "apiKey": "KEY", "name": "california_business_obligations" },
     "dagshub": {
       "repo": "OWNER/california-business-obligations",
       "token": "TOKEN",
       "replaceExistingFiles": true
     }
   }
   ```

   For existing public HF/Kaggle datasets set `existing: true`. Mendeley may require refreshing/rotating its OAuth
   access token. Check supported license choices and obtain valid numeric Figshare and string Mendeley IDs before use.

3. Run **Publish California dataset** manually on main with an already published version and `execute=false` to check
   the generated artifact, then set repository variable `DATASET_PUBLISHING_ENABLED=true` to enable automatic uploads.
   Run with `execute=true` for the first publication. Without the variable, npm releases still generate the downloadable
   export and no credentials or external provider requests are needed.

### Versions, retries, and operational behavior

Each npm release uses the npm version label (and GitHub tag `vX.Y.Z` in the separate dataset repository).
The workflow retains its CSV hash and per-provider status/ID in `california-publisher-state.json` on that
repository's default branch, using GitHub's content SHA for guarded writes. Do not edit it during a run.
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
