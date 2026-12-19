import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { publishDataset, platforms } from "../dist/index.js";
import { commandDiagnostic } from "../dist/shared.js";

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
  zenodo: { token: "zenodo-token" },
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
  dataset.creators = [
    { organizationName: "BusinessObligations", givenName: "Business", familyName: "Obligations" },
  ];
  const calls = [];
  const result = await publishDataset(dataset, {
    platforms: ["huggingface", "kaggle"],
    targets,
    execute: true,
    run: async (command, args, env) => {
      calls.push([command, ...args.slice(0, 2)]);
      if (command === "hf" && args[0] === "upload") {
        const card = await readFile(join(args[2], "README.md"), "utf8");
        checkSource(card);
        assert.match(card, /Publisher: BusinessObligations/);
        await assert.rejects(readFile(join(args[2], "secret.txt")), { code: "ENOENT" });
        assert.equal(env.HF_TOKEN, "hf-token");
      }
      if (command === "kaggle") {
        const metadata = JSON.parse(await readFile(join(args[3], "dataset-metadata.json"), "utf8"));
        checkSource(metadata.description);
        assert.match(metadata.description, /Publisher: BusinessObligations/);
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

test("Kaggle accepts a recommended API token without a legacy username/key", async (t) => {
  const dataset = await fixture(t);
  const token = "example-kaggle-api-token";
  const result = await publishDataset(dataset, {
    platforms: ["kaggle"],
    targets: { kaggle: { repo: "owner/licenses", token, license: "other" } },
    execute: true,
    run: async (command, args, env) => {
      assert.equal(command, "kaggle");
      assert.deepEqual(env, { KAGGLE_API_TOKEN: token });
      assert.ok(args.includes("--public"));
    },
  });
  assert.equal(result[0].status, "submitted");
});

test("only Hugging Face, Kaggle and Zenodo are supported dataset publishers", async (t) => {
  const dataset = await fixture(t);
  assert.deepEqual(platforms, ["huggingface", "kaggle", "zenodo"]);
  for (const platform of ["github", "figshare", "dataverse", "mendeley", "osf", "openml", "dagshub"]) {
    await assert.rejects(
      publishDataset(dataset, {
        targets,
        platforms: [platform],
        execute: true,
        fetch: () => assert.fail("network"),
      }),
      /supported platforms/,
    );
  }
});

test("Zenodo initializes metadata, uploads bytes and submits for publication", async (t) => {
  const dataset = await fixture(t);
  const base = "https://zenodo.org/api/deposit/depositions";
  const draft = { id: 12, links: { bucket: "https://zenodo.org/api/files/bucket" } };
  const steps = [
    ["POST", base, draft, (init) => checkSource(jsonBody(init).metadata.description)],
    [
      "POST",
      `${base}/12/files`,
      undefined,
      async (init) => {
        assert.equal(init.body.get("name"), "sample.csv");
        assert.equal(await init.body.get("file").text(), "city,fee\nOakland,10\n");
      },
    ],
    ["PUT", `${base}/12`, draft],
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

test("a failed upload reports the draft checkpoint without stopping other destinations", async (t) => {
  const dataset = await fixture(t);
  const checkpoints = [];
  const base = "https://zenodo.org/api/deposit/depositions";
  const draft = { id: 12, links: { bucket: "https://zenodo.org/api/files/bucket" } };
  const steps = [
    ["POST", base, draft],
    ["POST", `${base}/12/files`, { secret: "token" }, undefined, 500],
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
    ["POST", `${base}/19/files`, undefined],
    ["PUT", `${base}/19`, draft],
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

test("missing targets are reported independently during planning", async (t) => {
  const dataset = await fixture(t);
  const result = await publishDataset(dataset, {
    platforms: ["zenodo", "kaggle"],
    targets: { zenodo: targets.zenodo },
  });
  assert.deepEqual(
    result.map(({ status }) => status),
    ["planned", "failed"],
  );
});

test("resumes an existing Zenodo draft even if bucket link is absent", async (t) => {
  const dataset = await fixture(t);
  const base = "https://zenodo.org/api/deposit/depositions";
  const draft = { id: 12, links: {} };
  const steps = [
    ["GET", `${base}/12`, draft],
    ["POST", `${base}/12/files`, undefined],
    ["PUT", `${base}/12`, draft],
    ["POST", `${base}/12/actions/publish`, draft, undefined, 202],
  ];
  const result = await publishDataset(dataset, {
    platforms: ["zenodo"],
    targets: { zenodo: { ...targets.zenodo, draftId: "12" } },
    execute: true,
    fetch: mockFetch(steps),
  });
  assert.equal(result[0].id, "12");
  assert.equal(result[0].status, "submitted");
  assert.equal(steps.length, 0);
});

test("CLI diagnostics never return raw provider output or secrets", () => {
  const error = Object.assign(new Error("secret"), { stderr: "403 Client Error: token=SECRET" });
  assert.equal(commandDiagnostic(error), "HTTP 403 permission denied");
  assert.equal(
    commandDiagnostic(Object.assign(new Error("secret"), { stdout: "KAGGLE_TOKEN=SECRET" })),
    "command exited unsuccessfully",
  );
});

test("Hugging Face card loads only Parquet when it is among the files", async (t) => {
  const dataset = await fixture(t);
  const cards = [];
  const run = async (command, args) => {
    if (args[0] === "upload") {
      cards.push(await readFile(join(args[2], "README.md"), "utf8"));
    }
  };
  const options = { platforms: ["huggingface"], targets, execute: true, run };
  await publishDataset(dataset, options);
  await publishDataset(
    { ...dataset, files: [...dataset.files, { path: dataset.files[0], name: "rows.parquet" }] },
    options,
  );
  assert.doesNotMatch(cards[0], /configs:/);
  assert.match(cards[1], /data_files: "\*\.parquet"/);
});
