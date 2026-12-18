export const platforms = ["huggingface", "kaggle", "zenodo"] as const;
export type Platform = (typeof platforms)[number];

export interface DatasetFile {
  /** Local path; only explicitly listed files are uploaded. */
  path: string;
  /** Optional flat remote filename, defaulting to basename(path). */
  name?: string;
}

export interface Creator {
  /** Institutional creator display name; overrides the split-name display. */
  organizationName?: string;
  givenName: string;
  familyName: string;
  email?: string;
  affiliation?: string;
}

export interface Dataset {
  title: string;
  description: string;
  sourceUrl: string;
  /** Non-empty version label, used for repository versioning and metadata. */
  version: string;
  /** SPDX identifier; repository-specific license identifiers may differ. */
  license: string;
  creators: Creator[];
  files: (DatasetFile | string)[];
  keywords?: string[];
}

interface TokenTarget {
  token: string;
}
export interface Targets {
  huggingface?: TokenTarget & { repo: string; existing?: boolean; license?: string };
  kaggle?: { repo: string; existing?: boolean; license: string } & (
    { token: string } | { username: string; key: string }
  );
  zenodo?: TokenTarget & { sandbox?: boolean; license?: string; previousId?: string; draftId?: string };
}

export interface Publication {
  platform: Platform;
  status: "planned" | "published" | "submitted" | "failed";
  id?: string;
  url?: string;
  doi?: string;
  error?: string;
}

export type CommandRunner = (command: string, args: string[], env: Record<string, string>) => Promise<void>;

export interface PublishOptions {
  platforms?: Platform[] | "all";
  targets: Targets;
  /** Defaults to false. A dry run reads and validates local files only. */
  execute?: boolean;
  /** Injectable transports for CI and tests. */
  fetch?: typeof globalThis.fetch;
  run?: CommandRunner;
  /** Called immediately after a remote record is created, for manual recovery. */
  onCheckpoint?: (platform: Platform, id: string) => void;
}
