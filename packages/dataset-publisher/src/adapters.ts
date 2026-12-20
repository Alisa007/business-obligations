import type { Context } from "./shared.js";
import { description, repoName, required, withStaging } from "./shared.js";
import type { Publication, Targets } from "./types.js";

type Result = Omit<Publication, "platform" | "error">;
type Target<P extends keyof Targets> = NonNullable<Targets[P]>;

export async function huggingface(ctx: Context, target: Target<"huggingface">): Promise<Result> {
  const repo = repoName(target.repo);
  const token = required(target.token, "Hugging Face token");
  const license = target.license ?? ctx.dataset.license.toLowerCase();
  // With the same rows in several formats, tell the Hub to load the Parquet files only.
  const configs = ctx.files.some((file) => file.name.endsWith(".parquet"))
    ? `configs:\n  - config_name: default\n    data_files: "*.parquet"\n`
    : "";
  const card = `---\nlicense: ${JSON.stringify(license)}\n${configs}---\n\n# ${ctx.dataset.title}\n\n${description(ctx.dataset)}\n`;
  const env = { HF_TOKEN: token };
  if (!target.existing) {
    await ctx.run("hf", ["repos", "create", repo, "--type", "dataset"], env);
  }
  ctx.checkpoint(repo);
  await withStaging([...ctx.files, { name: "README.md", bytes: Buffer.from(card) }], async (dir) => {
    await ctx.run(
      "hf",
      [
        "upload",
        repo,
        dir,
        ".",
        "--repo-type",
        "dataset",
        "--commit-message",
        `Dataset ${ctx.dataset.version}`,
      ],
      env,
    );
  });
  return { status: "published", id: repo, url: `https://huggingface.co/datasets/${repo}` };
}

export async function kaggle(ctx: Context, target: Target<"kaggle">): Promise<Result> {
  const repo = repoName(target.repo);
  const env: Record<string, string> =
    "token" in target
      ? { KAGGLE_API_TOKEN: required(target.token, "Kaggle API token") }
      : {
          KAGGLE_USERNAME: required(target.username, "Kaggle username"),
          KAGGLE_KEY: required(target.key, "Kaggle API key"),
        };
  const metadata = {
    id: repo,
    title: ctx.dataset.title,
    description: description(ctx.dataset),
    licenses: [{ name: required(target.license, "Kaggle license") }],
  };
  const files = [
    ...ctx.files,
    { name: "dataset-metadata.json", bytes: Buffer.from(JSON.stringify(metadata)) },
  ];
  ctx.checkpoint(repo);
  await withStaging(files, async (dir) => {
    const args = target.existing
      ? ["datasets", "version", "-p", dir, "-m", `Dataset ${ctx.dataset.version}`, "--keep-tabular"]
      : ["datasets", "create", "-p", dir, "--public", "--keep-tabular"];
    await ctx.run("kaggle", args, env);
  });
  // Kaggle processes uploads asynchronously; acceptance is not proof of publication.
  return { status: "submitted", id: repo, url: `https://www.kaggle.com/datasets/${repo}` };
}
