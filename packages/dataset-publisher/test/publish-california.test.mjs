import assert from "node:assert/strict";
import { test } from "node:test";
import { stateStore, targetsFromEnv, recoveryTarget } from "../scripts/publish-california.mjs";

test("individual secrets support incremental rollout and override legacy settings", () => {
  const target = {
    repo: "BusinessObligations/california-business-obligations",
    token: "hf-token",
    existing: true,
  };
  assert.deepEqual(
    targetsFromEnv({
      DATASET_TARGETS_JSON: JSON.stringify({
        github: { token: "obsolete" },
        figshare: { token: "obsolete" },
        huggingface: { token: "old" },
      }),
      DATASET_DAGSHUB_TARGET_JSON: "not-json-ignored",
      DATASET_HUGGINGFACE_TARGET_JSON: JSON.stringify(target),
    }),
    { huggingface: target },
  );
  assert.throws(() => targetsFromEnv({}), /at least one/);
  assert.throws(() => targetsFromEnv({ DATASET_KAGGLE_TARGET_JSON: "{}" }), /Missing production target/);
  assert.throws(
    () => targetsFromEnv({ DATASET_HUGGINGFACE_TARGET_JSON: "secret-not-json" }),
    /Invalid dataset provider JSON/,
  );
});

test("Kaggle token configuration and legacy keys both work", () => {
  for (const auth of [{ token: "kaggle-token" }, { username: "owner", key: "legacy-key" }]) {
    const target = { repo: "owner/licenses", license: "other", ...auth };
    assert.deepEqual(targetsFromEnv({ DATASET_KAGGLE_TARGET_JSON: JSON.stringify(target) }), {
      kaggle: target,
    });
  }
  assert.throws(
    () =>
      targetsFromEnv({
        DATASET_KAGGLE_TARGET_JSON: JSON.stringify({ repo: "owner/licenses", license: "other", token: "" }),
      }),
    /Missing production target/,
  );
});

test("checkpoint branch retains only metadata and uses a guarded content SHA", async () => {
  const base = "https://api.github.com/repos/owner/source";
  const startSha = "a".repeat(40);
  const steps = [
    ["GET", base + "/git/ref/heads/dataset-publishing-state", null, 404],
    [
      "POST",
      base + "/git/refs",
      {},
      201,
      (body) => assert.deepEqual(body, { ref: "refs/heads/dataset-publishing-state", sha: startSha }),
    ],
    ["GET", base + "/contents/california-publisher-state.json?ref=dataset-publishing-state", null, 404],
    [
      "PUT",
      base + "/contents/california-publisher-state.json",
      { content: { sha: "first-sha" } },
      201,
      (body) => {
        assert.equal(body.branch, "dataset-publishing-state");
        assert.equal(body.sha, undefined);
        assert.deepEqual(JSON.parse(Buffer.from(body.content, "base64")), { schema: 1, versions: {} });
      },
    ],
    [
      "PUT",
      base + "/contents/california-publisher-state.json",
      { content: { sha: "second-sha" } },
      200,
      (body) => {
        assert.equal(body.sha, "first-sha");
      },
    ],
  ];
  const mockFetch = async (url, init) => {
    const [method, expectedUrl, payload, status = 200, verify] = steps.shift();
    assert.equal(url, expectedUrl);
    assert.equal(init.method ?? "GET", method);
    assert.equal(init.headers.Authorization, "Bearer workflow-token");
    if (verify) {
      verify(JSON.parse(init.body));
    }
    return new Response(JSON.stringify(payload), { status });
  };
  const checkpoint = await stateStore("owner/source", "workflow-token", startSha, mockFetch);
  await checkpoint.save();
  await checkpoint.save();
  assert.equal(steps.length, 0);
});

test("retry reuses a failed Zenodo draft for the same release", () => {
  const config = { token: "example" };
  assert.deepEqual(
    recoveryTarget("zenodo", config, { status: "failed", id: "253" }, { status: "submitted", id: "252" }),
    { token: "example", draftId: "253" },
  );
  assert.deepEqual(recoveryTarget("zenodo", config, undefined, { status: "published", id: "252" }), {
    token: "example",
    previousId: "252",
  });
  assert.deepEqual(recoveryTarget("zenodo", { ...config, draftId: "254" }, { status: "failed", id: "253" }), {
    ...config,
    draftId: "254",
  });
});
