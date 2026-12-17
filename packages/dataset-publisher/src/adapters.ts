import { createHash } from "node:crypto";
import type { Context } from "./shared.js";
import {
  auth,
  bytes,
  description,
  htmlDescription,
  json,
  nameOf,
  positiveId,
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
  const card = `---\nlicense: ${JSON.stringify(license)}\n---\n\n# ${ctx.dataset.title}\n\n${description(ctx.dataset)}\n`;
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
  const env = {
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

interface GitHubRelease {
  id: number;
  upload_url: string;
  html_url: string;
}
export async function github(ctx: Context, target: Target<"github">): Promise<Result> {
  const repo = repoName(target.repo);
  const base = `https://api.github.com/repos/${repo}`;
  const headers = {
    ...auth(target.token),
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  // Never publish to a private repo and never replace existing assets/releases implicitly.
  const info = await request<{ private: boolean }>(ctx, base, {}, headers);
  if (info.data.private) {
    throw new Error("GitHub target repository must be public");
  }
  const { data: draft } = await request<GitHubRelease>(
    ctx,
    `${base}/releases`,
    {
      method: "POST",
      ...json({
        tag_name: target.tag ?? ctx.dataset.version,
        name: ctx.dataset.title,
        body: description(ctx.dataset),
        draft: true,
      }),
    },
    headers,
  );
  ctx.checkpoint(String(draft.id));
  const uploadBase = draft.upload_url.split("{")[0];
  if (!uploadBase || new URL(uploadBase).hostname !== "uploads.github.com") {
    throw new Error("Invalid GitHub asset upload URL");
  }
  for (const file of ctx.files) {
    await upload(
      ctx,
      `${uploadBase}?name=${encodeURIComponent(file.name)}`,
      { method: "POST", headers: { "Content-Type": "application/octet-stream" }, body: bytes(file) },
      headers,
    );
  }
  const { data: published } = await request<GitHubRelease>(
    ctx,
    `${base}/releases/${draft.id}`,
    { method: "PATCH", ...json({ draft: false }) },
    headers,
  );
  return { status: "published", id: String(published.id), url: published.html_url };
}

interface ZenodoDeposit {
  id: number;
  doi?: string;
  links: { bucket: string; latest_draft?: string; html?: string };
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
  await request(ctx, `${base}/${draft.id}`, { method: "PUT", ...json({ metadata }) }, headers);
  if (new URL(draft.links.bucket).origin !== origin) {
    throw new Error("Unexpected Zenodo bucket origin");
  }
  for (const file of ctx.files) {
    await upload(
      ctx,
      `${draft.links.bucket}/${encodeURIComponent(file.name)}`,
      { method: "PUT", body: bytes(file), headers: { "Content-Type": "application/octet-stream" } },
      headers,
    );
  }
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

interface FigshareArticle {
  id: number;
  url_public_html?: string;
  doi?: string;
}
interface Location {
  location: string;
}
export async function figshare(ctx: Context, target: Target<"figshare">): Promise<Result> {
  const base = "https://api.figshare.com/v2/account/articles";
  const headers = auth(target.token, "token");
  positiveId(target.licenseId, "Figshare license ID");
  if (!target.categoryIds.length) {
    throw new Error("Figshare requires a category ID");
  }
  target.categoryIds.forEach((id) => positiveId(id, "Figshare category ID"));
  const metadata = {
    title: ctx.dataset.title,
    description: htmlDescription(ctx.dataset),
    defined_type: "dataset",
    license: target.licenseId,
    categories: target.categoryIds,
    tags: ctx.dataset.keywords ?? [],
    references: [ctx.dataset.sourceUrl],
  };
  let id: string;
  if (target.draftId) {
    id = target.draftId;
  } else {
    const { data } = await request<Location>(ctx, base, { method: "POST", ...json(metadata) }, headers);
    const location = new URL(data.location);
    if (location.origin !== new URL(base).origin) {
      throw new Error("Unexpected Figshare article origin");
    }
    id = required(location.pathname.split("/").pop(), "Figshare article ID");
  }
  ctx.checkpoint(id);
  const article = `${base}/${encodeURIComponent(id)}`;
  await request(ctx, article, { method: "PUT", ...json(metadata) }, headers);
  for (const file of ctx.files) {
    const { data: init } = await request<Location>(
      ctx,
      `${article}/files`,
      {
        method: "POST",
        ...json({
          name: file.name,
          size: file.bytes.length,
          md5: createHash("md5").update(file.bytes).digest("hex"),
        }),
      },
      headers,
    );
    if (new URL(init.location).origin !== new URL(base).origin) {
      throw new Error("Unexpected Figshare file origin");
    }
    const { data: info } = await request<{ upload_url: string }>(ctx, init.location, {}, headers);
    const uploadUrl = new URL(info.upload_url);
    if (uploadUrl.hostname !== "figshare.com" && !uploadUrl.hostname.endsWith(".figshare.com")) {
      throw new Error("Unexpected Figshare upload host");
    }
    const { data: parts } = await request<{
      parts: { partNo: number; startOffset: number; endOffset: number }[];
    }>(ctx, info.upload_url, {}, headers);
    for (const part of parts.parts) {
      if (
        !Number.isInteger(part.startOffset) ||
        !Number.isInteger(part.endOffset) ||
        part.startOffset < 0 ||
        part.endOffset < part.startOffset ||
        part.endOffset >= file.bytes.length
      ) {
        throw new Error("Invalid Figshare upload part");
      }
      await upload(
        ctx,
        `${info.upload_url}/${part.partNo}`,
        { method: "PUT", body: Uint8Array.from(file.bytes.subarray(part.startOffset, part.endOffset + 1)) },
        headers,
      );
    }
    await request(ctx, init.location, { method: "POST" }, headers);
  }
  await request(ctx, `${article}/publish`, { method: "POST" }, headers);
  const { data: published } = await request<FigshareArticle>(ctx, article, {}, headers);
  return { status: "submitted", id, url: published.url_public_html, doi: published.doi };
}

function field(typeName: string, value: unknown, multiple = false, typeClass = "primitive") {
  return { typeName, value, multiple, typeClass };
}
export async function dataverse(ctx: Context, target: Target<"dataverse">): Promise<Result> {
  const base = `${(target.server ?? "https://dataverse.harvard.edu").replace(/\/$/, "")}/api`;
  const headers = { "X-Dataverse-key": required(target.token, "Dataverse token") };
  const email = required(target.contactEmail, "Dataverse contact email");
  const citation = {
    fields: [
      field("title", ctx.dataset.title),
      field(
        "author",
        ctx.dataset.creators.map((a) => ({ authorName: field("authorName", nameOf(a)) })),
        true,
        "compound",
      ),
      field(
        "datasetContact",
        [
          {
            datasetContactName: field("datasetContactName", nameOf(ctx.dataset.creators[0]!)),
            datasetContactEmail: field("datasetContactEmail", email),
          },
        ],
        true,
        "compound",
      ),
      field(
        "dsDescription",
        [{ dsDescriptionValue: field("dsDescriptionValue", htmlDescription(ctx.dataset)) }],
        true,
        "compound",
      ),
      field("subject", [required(target.subject, "Dataverse subject")], true, "controlledVocabulary"),
    ],
  };
  let id = target.datasetId;
  let doi: string | undefined;
  if (!id) {
    const { data } = await request<{ data: { id: number; persistentId: string } }>(
      ctx,
      `${base}/dataverses/${encodeURIComponent(required(target.collection, "Dataverse collection"))}/datasets`,
      {
        method: "POST",
        ...json({
          datasetVersion: {
            license: {
              name: required(target.licenseName, "Dataverse license name"),
              uri: required(target.licenseUri, "Dataverse license URI"),
            },
            metadataBlocks: { citation },
          },
        }),
      },
      headers,
    );
    id = String(data.data.id);
    doi = data.data.persistentId.replace(/^doi:/, "");
  }
  ctx.checkpoint(id);
  const dataset = `${base}/datasets/${encodeURIComponent(id)}`;
  for (const file of ctx.files) {
    const form = new FormData();
    form.set("file", new Blob([bytes(file)]), file.name);
    form.set(
      "jsonData",
      JSON.stringify({ description: description(ctx.dataset), restrict: false, tabIngest: false }),
    );
    await request(ctx, `${dataset}/add`, { method: "POST", body: form }, headers);
  }
  const { status, data } = await request<{ data?: { persistentId?: string } }>(
    ctx,
    `${dataset}/actions/:publish?type=${target.versionType ?? "major"}`,
    { method: "POST" },
    headers,
  );
  doi = data.data?.persistentId?.replace(/^doi:/, "") ?? doi;
  return {
    status: status === 202 ? "submitted" : "published",
    id,
    doi,
    url: doi
      ? `https://doi.org/${doi}`
      : `${base.replace(/\/api$/, "")}/dataset.xhtml?id=${encodeURIComponent(id)}`,
  };
}

interface MendeleyDraft {
  id: string;
  version: number;
  doi?: { id: string };
}
export async function mendeley(ctx: Context, target: Target<"mendeley">): Promise<Result> {
  const base = "https://api.data.mendeley.com";
  const draftType = "application/vnd.mendeley-draft-dataset.1+json";
  const patchType = "application/vnd.mendeley-dataset-patch.1+json";
  const headers = { ...auth(target.token), Accept: draftType };
  const metadata = {
    name: ctx.dataset.title,
    description: description(ctx.dataset),
    contributors: ctx.dataset.creators.map((a) => ({
      first_name: a.givenName,
      last_name: a.familyName,
      email: a.email,
    })),
    data_licence: { id: required(target.licenseId, "Mendeley license ID") },
    categories: target.categoryIds.map((id) => ({ id })),
  };
  if (!target.categoryIds.length) {
    throw new Error("Mendeley requires a category ID");
  }
  let id = target.draftId;
  if (!id) {
    const { data } = await request<MendeleyDraft>(
      ctx,
      `${base}/datasets/drafts`,
      {
        method: "POST",
        body: JSON.stringify(metadata),
        headers: { "Content-Type": "application/vnd.mendeley-dataset-creation-request.1+json" },
      },
      headers,
    );
    id = data.id;
  }
  ctx.checkpoint(id);
  const article = `${base}/datasets/drafts/${encodeURIComponent(id)}`;
  await request(
    ctx,
    article,
    { method: "PATCH", body: JSON.stringify(metadata), headers: { "Content-Type": patchType } },
    headers,
  );
  for (const file of ctx.files) {
    const { data: ticket } = await request<{ id: string }>(
      ctx,
      `${base}/file_contents`,
      {
        method: "POST",
        body: bytes(file),
        headers: {
          "Content-Type": "application/octet-stream",
          Accept: "application/vnd.mendeley-content-ticket.1+json",
        },
      },
      headers,
    );
    await request(
      ctx,
      article,
      {
        method: "PATCH",
        body: JSON.stringify({ content_details: { id: ticket.id }, filename: file.name }),
        headers: { "Content-Type": patchType },
      },
      headers,
    );
  }
  const { data: published } = await request<MendeleyDraft>(
    ctx,
    article,
    { method: "POST", body: JSON.stringify(metadata), headers: { "Content-Type": draftType } },
    headers,
  );
  return {
    status: "submitted",
    id,
    doi: published.doi?.id,
    url: `https://data.mendeley.com/datasets/${id}/${published.version}`,
  };
}
