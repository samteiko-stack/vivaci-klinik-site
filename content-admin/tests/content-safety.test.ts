import assert from "node:assert/strict";
import test from "node:test";
import { contentRevision } from "../lib/content-revision.ts";
import {
  ContentStorageUnavailableError,
  assertContentWritesAvailable,
} from "../lib/content-write-guard.ts";
import { withContentFileLock } from "../lib/fs-path.ts";

test("content revisions change when content changes", () => {
  const first = contentRevision({ title: "First" });
  assert.equal(first, contentRevision({ title: "First" }));
  assert.notEqual(first, contentRevision({ title: "Second" }));
});

test("content writes fail closed on Vercel", () => {
  const original = process.env.VERCEL;
  process.env.VERCEL = "1";
  try {
    assert.throws(assertContentWritesAvailable, ContentStorageUnavailableError);
  } finally {
    if (original === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = original;
  }
});

test("serializes writes to the same content file", async () => {
  const events: string[] = [];
  let releaseFirst = () => {};
  const firstMayFinish = new Promise<void>((resolve) => {
    releaseFirst = resolve;
  });

  const first = withContentFileLock("same-file", async () => {
    events.push("first:start");
    await firstMayFinish;
    events.push("first:end");
  });
  const second = withContentFileLock("same-file", async () => {
    events.push("second:start");
    events.push("second:end");
  });

  await new Promise<void>((resolve) => setImmediate(resolve));
  assert.deepEqual(events, ["first:start"]);
  releaseFirst();
  await Promise.all([first, second]);
  assert.deepEqual(events, ["first:start", "first:end", "second:start", "second:end"]);
});
