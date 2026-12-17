import * as adapters from "./adapters.js";
import * as extraAdapters from "./extra-adapters.js";
import { contextFor, prepare } from "./shared.js";
import { platforms } from "./types.js";
import type { Dataset, Publication, PublishOptions } from "./types.js";
export { platforms } from "./types.js";
export type {
  Dataset,
  DatasetFile,
  Creator,
  Platform,
  Targets,
  Publication,
  PublishOptions,
  CommandRunner,
} from "./types.js";

/** Validate the explicit file list and publish to each requested destination independently. */
export async function publishDataset(dataset: Dataset, options: PublishOptions): Promise<Publication[]> {
  const selected = [
    ...new Set(options.platforms === "all" || !options.platforms ? platforms : options.platforms),
  ];
  if (!selected.length || selected.some((platform) => !platforms.includes(platform))) {
    throw new Error("Select one or more supported platforms");
  }
  const files = await prepare(dataset);
  const results: Publication[] = [];
  for (const platform of selected) {
    let id: string | undefined;
    try {
      if (!options.targets[platform]) {
        throw new Error(`Missing target configuration for ${platform}`);
      }
      if (!options.execute) {
        results.push({ platform, status: "planned" });
        continue;
      }
      const ctx = contextFor(dataset, files, options, platform, (value) => {
        id = value;
      });
      const target = options.targets;
      let result: Omit<Publication, "platform">;
      // Keep each platform's target type intact; avoid casts at the dispatch boundary.
      switch (platform) {
        case "huggingface":
          result = await adapters.huggingface(ctx, target.huggingface!);
          break;
        case "kaggle":
          result = await adapters.kaggle(ctx, target.kaggle!);
          break;
        case "github":
          result = await adapters.github(ctx, target.github!);
          break;
        case "zenodo":
          result = await adapters.zenodo(ctx, target.zenodo!);
          break;
        case "figshare":
          result = await adapters.figshare(ctx, target.figshare!);
          break;
        case "dataverse":
          result = await adapters.dataverse(ctx, target.dataverse!);
          break;
        case "mendeley":
          result = await adapters.mendeley(ctx, target.mendeley!);
          break;
        case "osf":
          result = await extraAdapters.osf(ctx, target.osf!);
          break;
        case "openml":
          result = await extraAdapters.openml(ctx, target.openml!);
          break;
        case "dagshub":
          result = await extraAdapters.dagshub(ctx, target.dagshub!);
          break;
      }
      results.push({ platform, ...result });
    } catch (error) {
      results.push({
        platform,
        status: "failed",
        id,
        error: error instanceof Error ? error.message : "Unknown publication error",
      });
    }
  }
  return results;
}
