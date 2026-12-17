import type { Context } from "./shared.js";
import { auth, bytes, description, nameOf, repoName, request, required, upload } from "./shared.js";
import type { Publication, Targets } from "./types.js";

type Result = Omit<Publication, "platform" | "error">;
type Target<P extends keyof Targets> = NonNullable<Targets[P]>;

interface OsfNode {
  data: { id: string; attributes: { public: unknown } };
}

function osfBody(attributes: Record<string, unknown>, id?: string): RequestInit {
  return {
    headers: { "Content-Type": "application/vnd.api+json" },
    body: JSON.stringify({ data: { type: "nodes", id, attributes } }),
  };
}

export async function osf(ctx: Context, target: Target<"osf">): Promise<Result> {
  const base = "https://api.osf.io/v2/nodes/";
  const headers = { ...auth(target.token), Accept: "application/vnd.api+json" };
  const attributes = {
    title: ctx.dataset.title,
    category: "project",
    description: description(ctx.dataset),
    tags: ctx.dataset.keywords ?? [],
  };
  let project: OsfNode;
  if (target.projectId) {
    ({ data: project } = await request<OsfNode>(
      ctx,
      `${base}${encodeURIComponent(target.projectId)}/`,
      {},
      headers,
    ));
    if (project.data.attributes.public !== true && !target.publishExistingPrivate) {
      throw new Error("Refusing to make an existing private OSF project public without explicit approval");
    }
  } else {
    ({ data: project } = await request<OsfNode>(
      ctx,
      base,
      { method: "POST", ...osfBody({ ...attributes, public: false }) },
      headers,
    ));
    if (project.data.attributes.public !== false) {
      throw new Error("New OSF project was not confirmed private");
    }
  }
  const id = required(project.data.id, "OSF project ID");
  ctx.checkpoint(id);
  // OSFStorage is the built-in provider. Waterbutler accepts raw bytes and explicit conflict behavior.
  for (const file of ctx.files) {
    const url = new URL(`https://files.osf.io/v1/resources/${encodeURIComponent(id)}/providers/osfstorage/`);
    url.searchParams.set("kind", "file");
    url.searchParams.set("name", file.name);
    url.searchParams.set("conflict", target.replaceExistingFiles ? "replace" : "warn");
    await upload(
      ctx,
      url.toString(),
      { method: "PUT", body: bytes(file), headers: { "Content-Type": "application/octet-stream" } },
      auth(target.token),
    );
  }
  const { data: published } = await request<OsfNode>(
    ctx,
    `${base}${encodeURIComponent(id)}/`,
    {
      method: "PATCH",
      ...osfBody({ ...attributes, public: true }, id),
    },
    headers,
  );
  return {
    status: published.data.attributes.public === true ? "published" : "submitted",
    id,
    url: `https://osf.io/${id}/`,
  };
}

function xml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function isXmlBasicLatin(value: string): boolean {
  for (let index = 0; index < value.length; index++) {
    const code = value.charCodeAt(index);
    if (code !== 9 && code !== 10 && code !== 13 && (code < 32 || code > 126)) {
      return false;
    }
  }
  return true;
}

export async function openml(ctx: Context, target: Target<"openml">): Promise<Result> {
  const origin = target.sandbox ? "https://test.openml.org" : "https://www.openml.org";
  const name = required(target.name, "OpenML dataset name");
  if (!/^[a-zA-Z0-9_.(),-]{1,128}$/.test(name)) {
    throw new Error("Invalid OpenML dataset name; use a slug without spaces");
  }
  const arffFiles = ctx.files.filter((file) => file.name.toLowerCase().endsWith(".arff"));
  const file = target.file
    ? arffFiles.find((entry) => entry.name === target.file)
    : arffFiles.length === 1
      ? arffFiles[0]
      : undefined;
  if (!file) {
    throw new Error(
      "OpenML requires exactly one selected ARFF file; set target.file to choose among multiple ARFF files",
    );
  }
  const d = ctx.dataset;
  const details = description(d);
  // OpenML's v1 XSD requires Basic Latin metadata. Reject instead of silently altering text.
  if (
    details.length > 16384 ||
    !isXmlBasicLatin(details) ||
    d.license.length > 64 ||
    !/^[\x20-\x7e]+$/.test(d.license)
  ) {
    throw new Error("OpenML description/license must meet the v1 Basic Latin length constraints");
  }
  const creators = d.creators.map(nameOf);
  if (creators.some((creator) => creator.length > 128 || !/^[\x20-\x7e]+$/.test(creator))) {
    throw new Error("OpenML creator names must be Basic Latin and at most 128 characters");
  }
  if (!/^[a-zA-Z0-9_.(),-]{1,128}$/.test(d.version)) {
    throw new Error("Invalid OpenML version label");
  }
  if (target.defaultTarget && !/^[a-zA-Z0-9_.(),-]{1,1024}$/.test(target.defaultTarget)) {
    throw new Error("Invalid OpenML default target attribute");
  }
  const elements = [
    `<oml:name>${xml(name)}</oml:name>`,
    `<oml:description>${xml(details)}</oml:description>`,
    "<oml:format>arff</oml:format>",
    ...creators.map((creator) => `<oml:creator>${xml(creator)}</oml:creator>`),
    `<oml:licence>${xml(d.license)}</oml:licence>`,
    ...(target.defaultTarget
      ? [`<oml:default_target_attribute>${xml(target.defaultTarget)}</oml:default_target_attribute>`]
      : []),
    `<oml:version_label>${xml(d.version)}</oml:version_label>`,
    "<oml:visibility>public</oml:visibility>",
    `<oml:original_data_url>${xml(d.sourceUrl)}</oml:original_data_url>`,
  ];
  const metadata = `<?xml version="1.0" encoding="UTF-8"?><oml:data_set_description xmlns:oml="http://openml.org/openml">${elements.join("")}</oml:data_set_description>`;
  const form = new FormData();
  // Match the official Python client's multipart fields. Never put the API key in the URL.
  form.set("api_key", required(target.apiKey, "OpenML API key"));
  form.set("description", new Blob([metadata], { type: "application/xml" }), "description.xml");
  form.set("dataset", new Blob([bytes(file)]), file.name);
  const { data } = await request<{ upload_data_set: { id: string | number } }>(
    ctx,
    `${origin}/api/v1/json/data`,
    { method: "POST", body: form },
  );
  const id = String(data.upload_data_set.id);
  if (!/^\d+$/.test(id)) {
    throw new Error("OpenML did not return a dataset ID");
  }
  ctx.checkpoint(id);
  return { status: "submitted", id, url: `${origin}/d/${id}` };
}

export async function dagshub(ctx: Context, target: Target<"dagshub">): Promise<Result> {
  const repo = repoName(target.repo);
  const base = `https://dagshub.com/api/v1/repos/${repo}`;
  const headers = auth(target.token);
  const { data: info } = await request<{ private: unknown; default_branch: string }>(ctx, base, {}, headers);
  if (info.private !== false) {
    throw new Error("DagsHub target must be an existing public repository");
  }
  const branch = encodeURIComponent(required(target.branch ?? info.default_branch, "DagsHub branch"));
  const form = new FormData();
  form.set("commit_choice", "direct");
  form.set("commit_message", `Dataset ${ctx.dataset.version}`);
  // Keep the README in Git alongside the explicit source files. Use the branch tip as a write lease on updates.
  form.set("versioning", "git");
  if (target.replaceExistingFiles) {
    const { data: head } = await request<{ commit: { id: string } }>(
      ctx,
      `${base}/branches/${branch}`,
      {},
      headers,
    );
    form.set("last_commit", required(head.commit.id, "DagsHub branch head"));
  }
  const card = `# ${ctx.dataset.title}\n\n${description(ctx.dataset)}\n`;
  for (const file of [...ctx.files, { name: "README.md", bytes: Buffer.from(card) }]) {
    form.append("files", new Blob([bytes(file)]), file.name);
  }
  ctx.checkpoint(repo);
  await upload(ctx, `${base}/content/${branch}/`, { method: "PUT", body: form }, headers);
  return { status: "published", id: repo, url: `https://dagshub.com/${repo}` };
}
