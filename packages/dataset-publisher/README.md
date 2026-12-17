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

Use `platforms: "all"` and configure all seven targets to publish everywhere. The default invocation is a dry run:
it validates and reads only the explicitly listed local files, checks that target configuration objects exist, and
never invokes subprocesses or HTTP. It does not verify credentials or remote validation rules. Results are
`planned`, `published`, `submitted` (accepted or processing, not independently verified as publicly visible), or
`failed`. An error on one platform does not prevent the other platforms from running.

## Configuration

Create accounts and API credentials through the provider first. Use environment secrets in CI rather than committing
credentials. Set up the proper public repository, account, metadata, category and license before a live publication.

| Target        | Options                                                                                                                      | Version/update strategy                                                                                                          |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Hugging Face  | `token`, `repo` (owner/name), optional `license`                                                                             | Set `existing: true` to upload to an existing public dataset.                                                                    |
| Kaggle        | `username`, `key` (legacy API key), `repo`, Kaggle `license` ID                                                              | Set `existing: true` to create a new version of an existing public dataset.                                                      |
| GitHub        | `token`, public `repo`, optional `tag`                                                                                       | Each version creates a draft release, uploads assets and publishes it. Existing tags/releases are not overwritten automatically. |
| Zenodo        | `token`, optional `sandbox`, license ID, `previousId` or `draftId`                                                           | `previousId` opens a new version; `draftId` resumes a target draft. Previous files not replaced by name may remain.              |
| Figshare      | `token`, `licenseId`, `categoryIds`, optional `draftId`                                                                      | New record by default; supply an existing draft to complete it.                                                                  |
| Dataverse     | `token`, `collection`, `contactEmail`, `subject`, `licenseName`, `licenseUri`, optional `server`, `datasetId`, `versionType` | `datasetId` adds files and publishes a new major/minor version; existing same-name files may need manual replacement.            |
| Mendeley Data | user OAuth `token`, `licenseId`, `categoryIds`, optional `draftId`                                                           | Supply an existing editable draft for updates. Client registration and moderation may apply.                                     |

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
- [GitHub releases](https://docs.github.com/en/rest/releases)
- [Zenodo deposit API](https://developers.zenodo.org/)
- [Figshare API v2](https://docs.figshare.com/v2/)
- [Dataverse native API](https://guides.dataverse.org/en/latest/api/native-api.html)
- [Mendeley Data API](https://data.mendeley.com/api/docs/) and [draft dataset operations](https://dev.mendeley.com/methods/)

## Verification

Tests use simulated repository responses and injected CLI runners. Authenticated end-to-end publishing has not been
performed. Validate against sandbox or throwaway public records before enabling automation; Mendeley in particular
requires a registered OAuth client and its migrated API must be confirmed with real credentials. This is an initial
integration package, not a guarantee that every repository will approve a dataset or pass SEO ranking credit.
