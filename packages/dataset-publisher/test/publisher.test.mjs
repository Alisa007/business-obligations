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
};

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

test("only Hugging Face and Kaggle are supported dataset publishers", async (t) => {
  const dataset = await fixture(t);
  assert.deepEqual(platforms, ["huggingface", "kaggle"]);
  for (const platform of [
    "zenodo",
    "github",
    "figshare",
    "dataverse",
    "mendeley",
    "osf",
    "openml",
    "dagshub",
  ]) {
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

test("missing targets are reported independently during planning", async (t) => {
  const dataset = await fixture(t);
  const result = await publishDataset(dataset, {
    platforms: ["huggingface", "kaggle"],
    targets: { huggingface: targets.huggingface },
  });
  assert.deepEqual(
    result.map(({ status }) => status),
    ["planned", "failed"],
  );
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

test("a failed Hugging Face upload reports its checkpoint and still submits to Kaggle", async (t) => {
  const dataset = await fixture(t);
  const checkpoints = [];
  const result = await publishDataset(dataset, {
    targets,
    execute: true,
    onCheckpoint: (platform, id) => checkpoints.push([platform, id]),
    run: async (command, args) => {
      if (command === "hf" && args[0] === "upload") {
        throw new Error("upload failed");
      }
    },
  });
  assert.deepEqual(checkpoints, [
    ["huggingface", "owner/licenses"],
    ["kaggle", "owner/licenses"],
  ]);
  assert.deepEqual(
    result.map(({ platform, status, id }) => [platform, status, id]),
    [
      ["huggingface", "failed", "owner/licenses"],
      ["kaggle", "submitted", "owner/licenses"],
    ],
  );
});
