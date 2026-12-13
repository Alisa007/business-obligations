import projects from "../../data/projects.json";
import sources from "../../data/project-sources.json";
import type { Condition } from "../types";

/** An obligation of a construction project, as stored in `data/projects.json` (checked by `schema/projects.schema.json`). */
export interface ProjectItem {
  id: string;
  title: string;
  category: "license" | "permit" | "registration" | "filing" | "payment" | "insurance" | "recordkeeping";
  authority: string;
  description: string;
  /** Ids in `data/project-sources.json`. */
  sources: string[];
  appliesWhen: Condition;
  schedule: { frequency: "per_event" };
  verified: { on: string; level?: "check" };
  jurisdiction: "federal" | "state";
  state?: string;
  reason: string;
}

/** The project obligations with their sources resolved to URLs. */
export const PROJECT_ITEMS: ReadonlyArray<ProjectItem & { url: string[] }> = /* @__PURE__ */ (
  projects as unknown as ProjectItem[]
).map((it) => ({
  ...it,
  url: it.sources.map((id) => {
    const url = (sources as Record<string, string>)[id];
    if (url === undefined) {
      throw new Error(`Unknown source "${id}" in data/projects.json (add it to data/project-sources.json)`);
    }
    return url;
  }),
}));
