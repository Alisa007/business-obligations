import { readFile, stat, mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type { Dataset, CommandRunner, Platform, PublishOptions } from "./types.js";

export interface FileData {
  name: string;
  bytes: Buffer;
}
export interface Context {
  dataset: Dataset;
  files: FileData[];
  run: CommandRunner;
  checkpoint: (id: string) => void;
}

export function required(value: string | undefined, label: string): string {
  if (!value?.trim()) {
    throw new Error(`Missing ${label}`);
  }
  return value;
}

export function repoName(repo: string): string {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_.-]*\/[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(repo)) {
    throw new Error("Repository must be owner/name");
  }
  return repo;
}

export function nameOf(creator: Dataset["creators"][number]): string {
  return creator.organizationName ?? `${creator.familyName}, ${creator.givenName}`;
}

export function description(d: Dataset): string {
  const publishers = d.creators.filter((creator) => creator.organizationName).map(nameOf);
  const attribution = publishers.length ? `\nPublisher: ${publishers.join("; ")}` : "";
  return `${d.description}${attribution}\n\nSource: ${d.sourceUrl}\nDataset version: ${d.version}\nLicense: ${d.license}`;
}

export async function prepare(d: Dataset): Promise<FileData[]> {
  for (const key of ["title", "description", "sourceUrl", "version", "license"] as const) {
    required(d[key], key);
  }
  const url = new URL(d.sourceUrl);
  if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) {
    throw new Error("sourceUrl must be HTTP(S) without credentials");
  }
  if (!d.creators.length || !d.files.length) {
    throw new Error("Provide at least one creator and data file");
  }
  for (const author of d.creators) {
    if (author.organizationName !== undefined) {
      required(author.organizationName, "creator organizationName");
    }
    required(author.givenName, "creator givenName");
    required(author.familyName, "creator familyName");
  }
  const names = new Set<string>(["readme.md", "dataset-metadata.json"]);
  const files: FileData[] = [];
  for (const entry of d.files) {
    const file = typeof entry === "string" ? { path: entry } : entry;
    const name = file.name ?? basename(file.path);
    if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(name) || names.has(name.toLowerCase())) {
      throw new Error(`Invalid, reserved or duplicate filename: ${name}`);
    }
    if (!(await stat(file.path)).isFile()) {
      throw new Error(`Not a regular file: ${name}`);
    }
    names.add(name.toLowerCase());
    files.push({ name, bytes: await readFile(file.path) });
  }
  return files;
}

export async function withStaging<T>(files: FileData[], f: (dir: string) => Promise<T>): Promise<T> {
  const dir = await mkdtemp(join(tmpdir(), "dataset-publisher-"));
  try {
    for (const file of files) {
      await writeFile(join(dir, file.name), file.bytes);
    }
    return await f(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export const runCommand: CommandRunner = async (command, args, env) => {
  try {
    await promisify(execFile)(command, args, {
      env: { ...process.env, ...env },
      timeout: 600_000,
      maxBuffer: 2 * 1024 * 1024,
    });
  } catch (error) {
    // Return only fixed, allowlisted diagnostic categories. Raw output may contain credentials or signed URLs.
    const diagnostic = commandDiagnostic(error);
    // eslint-disable-next-line preserve-caught-error -- the raw error can contain credentials
    throw new Error(`${command} failed (${diagnostic})`);
  }
};

// Inspect CLI output locally but never print or return arbitrary text from it.
export function commandDiagnostic(error: unknown): string {
  if (!(error instanceof Error)) {
    return "unknown command error";
  }
  const stderr = "stderr" in error && typeof error.stderr === "string" ? error.stderr : "";
  const stdout = "stdout" in error && typeof error.stdout === "string" ? error.stdout : "";
  const output = stderr + "\n" + stdout;
  if (/phone.*verif|verif.*phone/i.test(output)) {
    return "phone verification required";
  }
  if (/401 Client Error|HTTP(?:Error)?[^\n]{0,20}401|401 Unauthorized/i.test(output)) {
    return "HTTP 401 authentication rejected";
  }
  if (/403 Client Error|HTTP(?:Error)?[^\n]{0,20}403|403 Forbidden/i.test(output)) {
    return "HTTP 403 permission denied";
  }
  if (/400 Client Error|HTTP(?:Error)?[^\n]{0,20}400|400 Bad Request/i.test(output)) {
    return "HTTP 400 invalid request";
  }
  if (/429 Client Error|429 Too Many Requests/i.test(output)) {
    return "HTTP 429 rate limited";
  }
  if (/unrecognized arguments|no such option/i.test(output)) {
    return "unsupported CLI option";
  }
  if (/ModuleNotFoundError|ImportError/.test(output)) {
    return "CLI dependency unavailable";
  }
  if (/authentication credentials|not authenticated|invalid token|api token.*invalid/i.test(output)) {
    return "authentication rejected";
  }
  return "command exited unsuccessfully";
}

export function contextFor(
  dataset: Dataset,
  files: FileData[],
  options: PublishOptions,
  platform: Platform,
  save: (id: string) => void,
): Context {
  return {
    dataset,
    files,
    run: options.run ?? runCommand,
    checkpoint: (id) => {
      save(id);
      options.onCheckpoint?.(platform, id);
    },
  };
}
