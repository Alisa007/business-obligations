import type { Context } from "./shared.js";
import {
  auth,
  bytes,
  description,
  htmlDescription,
  json,
  nameOf,
  repoName,
  request,
  required,
  upload,
  withStaging,
} from "./shared.js";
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

interface ZenodoDeposit {
  id: number;
  doi?: string;
  links: { bucket?: string; latest_draft?: string; html?: string };
}
export async function zenodo(ctx: Context, target: Target<"zenodo">): Promise<Result> {
  const origin = target.sandbox ? "https://sandbox.zenodo.org" : "https://zenodo.org";
  const base = `${origin}/api/deposit/depositions`;
  const headers = { ...auth(target.token), "User-Agent": "business-obligations-dataset-publisher/0.1.0" };
  const metadata = {
    title: ctx.dataset.title,
    upload_type: "dataset",
    description: htmlDescription(ctx.dataset),
    creators: ctx.dataset.creators.map((a) => ({ name: nameOf(a), affiliation: a.affiliation })),
    license: target.license ?? ctx.dataset.license.toLowerCase(),
    version: ctx.dataset.version,
    access_right: "open",
    keywords: ctx.dataset.keywords ?? [],
    related_identifiers: [{ identifier: ctx.dataset.sourceUrl, relation: "isSupplementTo", scheme: "url" }],
  };
  let draft: ZenodoDeposit;
  if (target.draftId) {
    ({ data: draft } = await request<ZenodoDeposit>(
      ctx,
      `${base}/${encodeURIComponent(target.draftId)}`,
      {},
      headers,
    ));
  } else if (target.previousId) {
    const response = await request<ZenodoDeposit>(
      ctx,
      `${base}/${encodeURIComponent(target.previousId)}/actions/newversion`,
      { method: "POST" },
      headers,
    );
    const link = required(response.data.links.latest_draft, "Zenodo new draft URL");
    if (new URL(link).origin !== origin) {
      throw new Error("Unexpected Zenodo draft origin");
    }
    ({ data: draft } = await request<ZenodoDeposit>(ctx, link, {}, headers));
  } else {
    ({ data: draft } = await request<ZenodoDeposit>(
      ctx,
      base,
      { method: "POST", ...json({ metadata }) },
      headers,
    ));
  }
  ctx.checkpoint(String(draft.id));
  // The documented deposition-files endpoint supports small files without requiring a bucket URL.
  // For larger files, continue to use Zenodo's bucket endpoint.
  for (const file of ctx.files) {
    if (file.bytes.length <= 100_000_000) {
      const body = new FormData();
      body.append("name", file.name);
      body.append("file", new Blob([bytes(file)]), file.name);
      await upload(ctx, `${base}/${draft.id}/files`, { method: "POST", body }, headers);
    } else {
      const bucket = required(draft.links.bucket, "Zenodo bucket URL");
      if (new URL(bucket).origin !== origin) {
        throw new Error("Unexpected Zenodo bucket origin");
      }
      await upload(
        ctx,
        `${bucket}/${encodeURIComponent(file.name)}`,
        { method: "PUT", body: bytes(file), headers: { "Content-Type": "application/octet-stream" } },
        headers,
      );
    }
  }
  await request(ctx, `${base}/${draft.id}`, { method: "PUT", ...json({ metadata }) }, headers);
  const { data: published } = await request<ZenodoDeposit>(
    ctx,
    `${base}/${draft.id}/actions/publish`,
    { method: "POST" },
    headers,
  );
  return {
    status: "submitted",
    id: String(published.id),
    url: published.links.html ?? `${origin}/records/${published.id}`,
    doi: published.doi,
  };
}
