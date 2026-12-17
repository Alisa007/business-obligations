import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { publishDataset, platforms } from "../dist/index.js";

async function fixture(t) {
  const dir = await mkdtemp(join(tmpdir(), "publisher-test-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const path = join(dir, "sample.csv");
  await writeFile(path, "city,fee\nOakland,10\n");
  await writeFile(join(dir, "secret.txt"), "must not upload");
  return {
    title: "US licenses",
    description: "Example regulatory dataset",
    sourceUrl: "https://businessobligations.com/datasets",
    version: "1.0.0",
    license: "CC-BY-4.0",
    creators: [{ givenName: "Example", familyName: "Author", email: "author@example.com" }],
    files: [path],
  };
}

const targets = {
  huggingface: { repo: "owner/licenses", token: "hf-token" },
  kaggle: { repo: "owner/licenses", username: "owner", key: "kaggle-key", license: "CC-BY-4.0" },
  github: { repo: "owner/licenses", token: "github-token" },
  zenodo: { token: "zenodo-token" },
  figshare: { token: "figshare-token", categoryIds: [1], licenseId: 1 },
  dataverse: {
    token: "dv-token",
    collection: "owner",
    contactEmail: "author@example.com",
    subject: "Social Sciences",
    licenseName: "CC BY 4.0",
    licenseUri: "https://creativecommons.org/licenses/by/4.0/",
  },
  mendeley: { token: "md-token", licenseId: "cc-by", categoryIds: ["category"] },
  osf: { token: "osf-token" },
  openml: { apiKey: "oml-token", name: "us-licenses" },
  dagshub: { token: "dagshub-token", repo: "owner/licenses" },
};

function mockFetch(steps) {
  return async (url, init = {}) => {
    const expected = steps.shift();
    assert.ok(expected, `Unexpected request ${url}`);
    const [method, path, data, verify, status = 200] = expected;
    assert.equal(init.method ?? "GET", method);
    assert.equal(url, path);
    if (verify) {
      await verify(init);
    }
    return new Response(data === undefined ? null : JSON.stringify(data), { status });
  };
}

function jsonBody(init) {
  return JSON.parse(init.body);
}
function checkSource(value) {
  assert.match(value, /https:\/\/businessobligations\.com\/datasets/);
}

test("all targets plan by default without requests or subprocesses", async (t) => {
  const dataset = await fixture(t);
  const results = await publishDataset(dataset, {
    targets,
    platforms: "all",
    fetch: () => assert.fail("network"),
    run: () => assert.fail("process"),
  });
  assert.deepEqual(
    results,
    platforms.map((platform) => ({ platform, status: "planned" })),
  );
});

test("rejects duplicate and internal metadata filenames before network access", async (t) => {
  const dataset = await fixture(t);
  const input = dataset.files[0];
  for (const files of [
    [input, input],
    [{ path: input, name: "README.md" }],
    [{ path: input, name: "../wrong" }],
  ]) {
    await assert.rejects(publishDataset({ ...dataset, files }, { targets }), /filename/);
  }
});

test("Hugging Face and Kaggle stage only explicit files and source metadata", async (t) => {
  const dataset = await fixture(t);
  const calls = [];
  const result = await publishDataset(dataset, {
    platforms: ["huggingface", "kaggle"],
    targets,
    execute: true,
    run: async (command, args, env) => {
      calls.push([command, ...args.slice(0, 2)]);
      if (command === "hf" && args[0] === "upload") {
        checkSource(await readFile(join(args[2], "README.md"), "utf8"));
        await assert.rejects(readFile(join(args[2], "secret.txt")), { code: "ENOENT" });
        assert.equal(env.HF_TOKEN, "hf-token");
      }
      if (command === "kaggle") {
        checkSource(JSON.parse(await readFile(join(args[3], "dataset-metadata.json"), "utf8")).description);
        assert.ok(args.includes("--public"));
        assert.equal(env.KAGGLE_KEY, "kaggle-key");
      }
    },
  });
  assert.deepEqual(
    calls.map((c) => c.slice(0, 2)),
    [
      ["hf", "repos"],
      ["hf", "upload"],
      ["kaggle", "datasets"],
    ],
  );
  assert.deepEqual(
    result.map((r) => r.status),
    ["published", "submitted"],
  );
});

test("GitHub publishes after uploading all assets to a draft release", async (t) => {
  const dataset = await fixture(t);
  const base = "https://api.github.com/repos/owner/licenses";
  const steps = [
    ["GET", base, { private: false }],
    [
      "POST",
      `${base}/releases`,
      {
        id: 42,
        upload_url: "https://uploads.github.com/repos/owner/licenses/releases/42/assets{?name,label}",
      },
      (init) => {
        assert.equal(jsonBody(init).draft, true);
        checkSource(jsonBody(init).body);
      },
    ],
    [
      "POST",
      "https://uploads.github.com/repos/owner/licenses/releases/42/assets?name=sample.csv",
      undefined,
      (init) => assert.match(Buffer.from(init.body).toString(), /Oakland/),
      201,
    ],
    [
      "PATCH",
      `${base}/releases/42`,
      { id: 42, html_url: "https://github.com/owner/licenses/releases/tag/1.0.0" },
      (init) => assert.equal(jsonBody(init).draft, false),
    ],
  ];
  const result = await publishDataset(dataset, {
    platforms: ["github"],
    targets,
    execute: true,
    fetch: mockFetch(steps),
  });
  assert.equal(result[0].status, "published");
  assert.equal(steps.length, 0);
});

test("Zenodo initializes metadata, uploads bytes and submits for publication", async (t) => {
  const dataset = await fixture(t);
  const base = "https://zenodo.org/api/deposit/depositions";
  const draft = { id: 12, links: { bucket: "https://zenodo.org/api/files/bucket" } };
  const steps = [
    ["POST", base, draft, (init) => checkSource(jsonBody(init).metadata.description)],
    ["PUT", `${base}/12`, draft],
    ["PUT", `${draft.links.bucket}/sample.csv`, undefined],
    ["POST", `${base}/12/actions/publish`, { ...draft, doi: "10.5281/zenodo.12" }, undefined, 202],
  ];
  const result = await publishDataset(dataset, {
    platforms: ["zenodo"],
    targets,
    execute: true,
    fetch: mockFetch(steps),
  });
  assert.equal(result[0].status, "submitted");
  assert.equal(result[0].doi, "10.5281/zenodo.12");
  assert.equal(steps.length, 0);
});

test("Figshare handles multipart uploads including inclusive offsets", async (t) => {
  const dataset = await fixture(t);
  const length = (await readFile(dataset.files[0])).length;
  const base = "https://api.figshare.com/v2/account/articles";
  const file = `${base}/15/files/2`;
  const up = "https://uploads.figshare.com/upload/mock";
  const steps = [
    ["POST", base, { location: `${base}/15` }],
    ["PUT", `${base}/15`, undefined, (init) => checkSource(jsonBody(init).description)],
    ["POST", `${base}/15/files`, { location: file }, (init) => assert.equal(jsonBody(init).size, length)],
    ["GET", file, { upload_url: up }],
    [
      "GET",
      up,
      {
        parts: [
          { partNo: 1, startOffset: 0, endOffset: 2 },
          { partNo: 2, startOffset: 3, endOffset: length - 1 },
        ],
      },
    ],
    ["PUT", `${up}/1`, undefined, (init) => assert.equal(init.body.length, 3)],
    ["PUT", `${up}/2`, undefined, (init) => assert.equal(init.body.length, length - 3)],
    ["POST", file, undefined],
    ["POST", `${base}/15/publish`, undefined],
    [
      "GET",
      `${base}/15`,
      { doi: "10.6084/m9.figshare.15", url_public_html: "https://figshare.com/articles/dataset/15" },
    ],
  ];
  const result = await publishDataset(dataset, {
    platforms: ["figshare"],
    targets,
    execute: true,
    fetch: mockFetch(steps),
  });
  assert.equal(result[0].status, "submitted");
  assert.equal(steps.length, 0);
});

test("Dataverse creates a citable dataset and uploads form data", async (t) => {
  const dataset = await fixture(t);
  const base = "https://dataverse.harvard.edu/api";
  const steps = [
    [
      "POST",
      `${base}/dataverses/owner/datasets`,
      { data: { id: 21, persistentId: "doi:10.7910/DVN/ABC" } },
      (init) => checkSource(init.body),
    ],
    [
      "POST",
      `${base}/datasets/21/add`,
      { status: "OK" },
      (init) => assert.equal(init.body.get("file").name, "sample.csv"),
    ],
    [
      "POST",
      `${base}/datasets/21/actions/:publish?type=major`,
      { data: { persistentId: "doi:10.7910/DVN/ABC" } },
      undefined,
      202,
    ],
  ];
  const result = await publishDataset(dataset, {
    platforms: ["dataverse"],
    targets,
    execute: true,
    fetch: mockFetch(steps),
  });
  assert.equal(result[0].status, "submitted");
  assert.equal(result[0].url, "https://doi.org/10.7910/DVN/ABC");
  assert.equal(steps.length, 0);
});

test("Mendeley uses current API host, links file content and submits draft", async (t) => {
  const dataset = await fixture(t);
  const base = "https://api.data.mendeley.com";
  const draft = `${base}/datasets/drafts/md1`;
  const steps = [
    ["POST", `${base}/datasets/drafts`, { id: "md1" }, (init) => checkSource(jsonBody(init).description)],
    ["PATCH", draft, { id: "md1" }],
    [
      "POST",
      `${base}/file_contents`,
      { id: "ticket1" },
      (init) => assert.equal(init.headers.get("accept"), "application/vnd.mendeley-content-ticket.1+json"),
    ],
    ["PATCH", draft, { id: "md1" }, (init) => assert.equal(jsonBody(init).content_details.id, "ticket1")],
    ["POST", draft, { id: "md1", version: 1, doi: { id: "10.17632/md1.1" } }],
  ];
  const result = await publishDataset(dataset, {
    platforms: ["mendeley"],
    targets,
    execute: true,
    fetch: mockFetch(steps),
  });
  assert.equal(result[0].status, "submitted");
  assert.equal(result[0].doi, "10.17632/md1.1");
  assert.equal(steps.length, 0);
});

test("a failed upload reports the draft checkpoint without stopping other destinations", async (t) => {
  const dataset = await fixture(t);
  const checkpoints = [];
  const base = "https://zenodo.org/api/deposit/depositions";
  const draft = { id: 12, links: { bucket: "https://zenodo.org/api/files/bucket" } };
  const steps = [
    ["POST", base, draft],
    ["PUT", `${base}/12`, draft],
    ["PUT", `${draft.links.bucket}/sample.csv`, { secret: "token" }, undefined, 500],
  ];
  const result = await publishDataset(dataset, {
    platforms: ["zenodo", "huggingface"],
    targets,
    execute: true,
    fetch: mockFetch(steps),
    run: async () => {},
    onCheckpoint: (platform, id) => checkpoints.push([platform, id]),
  });
  assert.deepEqual(
    result.map((r) => r.status),
    ["failed", "published"],
  );
  assert.equal(result[0].id, "12");
  assert.doesNotMatch(result[0].error, /token/);
  assert.deepEqual(checkpoints, [
    ["zenodo", "12"],
    ["huggingface", "owner/licenses"],
  ]);
  assert.equal(steps.length, 0);
});

test("existing Hugging Face and Kaggle datasets use update commands", async (t) => {
  const dataset = await fixture(t);
  const commands = [];
  const result = await publishDataset(dataset, {
    platforms: ["huggingface", "kaggle"],
    targets: {
      huggingface: { ...targets.huggingface, existing: true },
      kaggle: { ...targets.kaggle, existing: true },
    },
    execute: true,
    run: async (command, args) => {
      commands.push([command, ...args]);
    },
  });
  assert.equal(commands.length, 2);
  assert.deepEqual(commands[0].slice(0, 2), ["hf", "upload"]);
  assert.deepEqual(commands[1].slice(0, 3), ["kaggle", "datasets", "version"]);
  assert.deepEqual(
    result.map(({ status }) => status),
    ["published", "submitted"],
  );
});

test("Zenodo updates a dataset using the latest version draft URL", async (t) => {
  const dataset = await fixture(t);
  const base = "https://zenodo.org/api/deposit/depositions";
  const draft = { id: 19, links: { bucket: "https://zenodo.org/api/files/newbucket" } };
  const steps = [
    ["POST", `${base}/12/actions/newversion`, { id: 12, links: { latest_draft: `${base}/19` } }],
    ["GET", `${base}/19`, draft],
    ["PUT", `${base}/19`, draft],
    ["PUT", `${draft.links.bucket}/sample.csv`, undefined],
    ["POST", `${base}/19/actions/publish`, draft, undefined, 202],
  ];
  const result = await publishDataset(dataset, {
    platforms: ["zenodo"],
    targets: { zenodo: { ...targets.zenodo, previousId: "12" } },
    execute: true,
    fetch: mockFetch(steps),
  });
  assert.equal(result[0].id, "19");
  assert.equal(result[0].status, "submitted");
  assert.equal(steps.length, 0);
});

test("a private GitHub repository is rejected before release creation", async (t) => {
  const dataset = await fixture(t);
  const steps = [["GET", "https://api.github.com/repos/owner/licenses", { private: true }]];
  const result = await publishDataset(dataset, {
    platforms: ["github"],
    targets,
    execute: true,
    fetch: mockFetch(steps),
  });
  assert.equal(result[0].status, "failed");
  assert.match(result[0].error, /public/);
  assert.equal(steps.length, 0);
});

test("missing targets are reported independently during planning", async (t) => {
  const dataset = await fixture(t);
  const result = await publishDataset(dataset, {
    platforms: ["zenodo", "github"],
    targets: { zenodo: targets.zenodo },
  });
  assert.deepEqual(
    result.map(({ status }) => status),
    ["planned", "failed"],
  );
});

test("OSF creates a private project, uploads the explicit files, then makes it public", async (t) => {
  const dataset = await fixture(t);
  const base = "https://api.osf.io/v2/nodes/";
  const project = { data: { id: "abc12", attributes: { public: false } } };
  const steps = [
    [
      "POST",
      base,
      project,
      (init) => {
        const attr = jsonBody(init).data.attributes;
        assert.equal(attr.public, false);
        checkSource(attr.description);
      },
    ],
    [
      "PUT",
      "https://files.osf.io/v1/resources/abc12/providers/osfstorage/?kind=file&name=sample.csv&conflict=warn",
      undefined,
      (init) => assert.match(Buffer.from(init.body).toString(), /Oakland/),
      201,
    ],
    [
      "PATCH",
      `${base}abc12/`,
      { data: { id: "abc12", attributes: { public: true } } },
      (init) => assert.equal(jsonBody(init).data.attributes.public, true),
    ],
  ];
  const result = await publishDataset(dataset, {
    platforms: ["osf"],
    targets,
    execute: true,
    fetch: mockFetch(steps),
  });
  assert.equal(result[0].status, "published");
  assert.equal(result[0].url, "https://osf.io/abc12/");
  assert.equal(steps.length, 0);
});

test("OSF never exposes an existing private project's contents without explicit approval", async (t) => {
  const dataset = await fixture(t);
  const steps = [
    ["GET", "https://api.osf.io/v2/nodes/abc12/", { data: { id: "abc12", attributes: { public: false } } }],
  ];
  const result = await publishDataset(dataset, {
    platforms: ["osf"],
    targets: { osf: { ...targets.osf, projectId: "abc12" } },
    execute: true,
    fetch: mockFetch(steps),
  });
  assert.equal(result[0].status, "failed");
  assert.match(result[0].error, /private OSF project/);
  assert.equal(steps.length, 0);
});

test("OSF resumes a reviewed private project and explicitly replaces files", async (t) => {
  const dataset = await fixture(t);
  const base = "https://api.osf.io/v2/nodes/abc12/";
  const steps = [
    ["GET", base, { data: { id: "abc12", attributes: { public: false } } }],
    [
      "PUT",
      "https://files.osf.io/v1/resources/abc12/providers/osfstorage/?kind=file&name=sample.csv&conflict=replace",
      undefined,
    ],
    ["PATCH", base, { data: { id: "abc12", attributes: { public: true } } }],
  ];
  const result = await publishDataset(dataset, {
    platforms: ["osf"],
    targets: {
      osf: { ...targets.osf, projectId: "abc12", publishExistingPrivate: true, replaceExistingFiles: true },
    },
    execute: true,
    fetch: mockFetch(steps),
  });
  assert.equal(result[0].status, "published");
  assert.equal(steps.length, 0);
});

test("OpenML sends only a selected ARFF table and ordered XML metadata, using the sandbox when requested", async (t) => {
  const dataset = await fixture(t);
  const path = join(dataset.files[0], "..", "sample.arff");
  await writeFile(path, "@RELATION licensing\n@ATTRIBUTE fee NUMERIC\n@DATA\n10\n");
  dataset.files.push(path);
  dataset.description += " & <test>";
  const steps = [
    [
      "POST",
      "https://test.openml.org/api/v1/json/data",
      { upload_data_set: { id: "123" } },
      async (init) => {
        const form = init.body;
        assert.equal(form.get("api_key"), "oml-token");
        assert.equal(form.get("dataset").name, "sample.arff");
        assert.match(await form.get("dataset").text(), /@RELATION licensing/);
        assert.equal(form.getAll("dataset").length, 1);
        const xml = await form.get("description").text();
        checkSource(xml);
        assert.match(xml, /&amp; &lt;test&gt;/);
        assert.match(xml, /<oml:format>arff<\/oml:format>/);
        assert.match(xml, /<oml:visibility>public<\/oml:visibility>/);
      },
    ],
  ];
  const result = await publishDataset(dataset, {
    platforms: ["openml"],
    targets: { openml: { ...targets.openml, sandbox: true, file: "sample.arff" } },
    execute: true,
    fetch: mockFetch(steps),
  });
  assert.equal(result[0].status, "submitted");
  assert.equal(result[0].url, "https://test.openml.org/d/123");
  assert.equal(steps.length, 0);
});

test("OpenML refuses non-ARFF files rather than uploading incompatible content", async (t) => {
  const dataset = await fixture(t);
  const result = await publishDataset(dataset, {
    platforms: ["openml"],
    targets,
    execute: true,
    fetch: () => assert.fail("network"),
  });
  assert.equal(result[0].status, "failed");
  assert.match(result[0].error, /ARFF/);
});

test("DagsHub commits data and source-attributed README together to public repository", async (t) => {
  const dataset = await fixture(t);
  const base = "https://dagshub.com/api/v1/repos/owner/licenses";
  const steps = [
    ["GET", base, { private: false, default_branch: "main" }],
    [
      "PUT",
      `${base}/content/main/`,
      undefined,
      async (init) => {
        const form = init.body;
        assert.equal(form.get("commit_choice"), "direct");
        assert.equal(form.get("last_commit"), null);
        const files = form.getAll("files");
        assert.deepEqual(
          files.map((f) => f.name),
          ["sample.csv", "README.md"],
        );
        checkSource(await files[1].text());
        assert.equal(init.headers.get("Authorization"), "Bearer dagshub-token");
      },
    ],
  ];
  const result = await publishDataset(dataset, {
    platforms: ["dagshub"],
    targets,
    execute: true,
    fetch: mockFetch(steps),
  });
  assert.equal(result[0].status, "published");
  assert.equal(steps.length, 0);
});

test("DagsHub protects an explicit file replacement with the branch SHA", async (t) => {
  const dataset = await fixture(t);
  const base = "https://dagshub.com/api/v1/repos/owner/licenses";
  const steps = [
    ["GET", base, { private: false, default_branch: "main" }],
    ["GET", `${base}/branches/main`, { commit: { id: "head-sha" } }],
    [
      "PUT",
      `${base}/content/main/`,
      undefined,
      (init) => assert.equal(init.body.get("last_commit"), "head-sha"),
    ],
  ];
  const result = await publishDataset(dataset, {
    platforms: ["dagshub"],
    targets: { dagshub: { ...targets.dagshub, replaceExistingFiles: true } },
    execute: true,
    fetch: mockFetch(steps),
  });
  assert.equal(result[0].status, "published");
  assert.equal(steps.length, 0);
});

test("DagsHub refuses private repositories", async (t) => {
  const dataset = await fixture(t);
  const steps = [
    ["GET", "https://dagshub.com/api/v1/repos/owner/licenses", { private: true, default_branch: "main" }],
  ];
  const result = await publishDataset(dataset, {
    platforms: ["dagshub"],
    targets,
    execute: true,
    fetch: mockFetch(steps),
  });
  assert.equal(result[0].status, "failed");
  assert.match(result[0].error, /public repository/);
  assert.equal(steps.length, 0);
});
