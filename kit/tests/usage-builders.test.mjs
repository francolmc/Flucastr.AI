import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, symlinkSync } from "node:fs";
import * as fsp from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { collectDirectBuilders } from "../extensions/usage-builders.mjs";

const temp = mkdtempSync(join(tmpdir(), "flucastr-usage-builders-"));
test("subagent direct builder references are identity-bound and fail closed", async (t) => {
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const parent = join(temp, "parent.jsonl");
  const parentBase = parent.slice(0, -".jsonl".length);
  const usage = (input, cost = { total: 0.5, totalFromProvider: true }) => ({ input, output: 2, cacheRead: 3, cacheWrite: 4, cost });
  const estimatedCost = { input: 0.1, output: 0.2, cacheRead: 0.3, cacheWrite: 0.4, total: 1, totalFromProvider: false };
  const writeSession = (runId, index, contents) => {
    const file = join(parentBase, runId, `run-${index}`, "session.jsonl");
    mkdirSync(join(parentBase, runId, `run-${index}`), { recursive: true });
    writeFileSync(file, contents);
    return file;
  };
  const session = (id, input = 7) => `${JSON.stringify({ type: "session", version: 3, id })}\n${JSON.stringify({ type: "message", id: "12345678", message: { role: "assistant", usage: usage(input) } })}\n`;
  const entry = (runId, indices, overrides = {}) => ({ type: "message", message: { role: "toolResult", toolName: "subagent", details: { runId, results: indices.map((index) => ({ index,
    sessionFile: join(parentBase, runId, `run-${index}`, "session.jsonl"), ...(overrides.context !== undefined ? { context: overrides.context } : {}) })) }, ...overrides } });
  writeSession("opaque_run", 0, session("child0", 7));
  writeSession("opaque_run", 1, session("child1", 9));
  const entries = [entry("opaque_run", [0, 1, 0])];
  const builders = await collectDirectBuilders({ entries, parentSessionFile: parent });
  assert.equal(builders.length, 2, "both indexes retained, repeat deduplicated");
  assert.deepEqual(builders[0].metrics.cost, { value: 0.5, provenance: "reported" });
  assert.notEqual(builders[0].id, builders[1].id);
  assert.match(builders[0].id, /^[0-9a-f]{64}$/);
  assert.deepEqual(builders.map((b) => b.metrics.input.value), [7, 9]);
  assert.equal(JSON.stringify(builders).includes(parentBase), false);

  const freshFile = writeSession("fresh_run", 0, `${JSON.stringify({ type: "session", id: "fresh-child", parentSession: parent })}\n${JSON.stringify({ type: "message", id: "abcdef01", message: { role: "assistant", usage: usage(13) } })}\n`);
  const freshEntries = [entry("fresh_run", [0], { context: "fresh" })];
  const fresh = await collectDirectBuilders({ entries: freshEntries, parentSessionFile: parent, parentEntryIds: ["12345678"] });
  assert.equal(fresh.length, 1, "explicit fresh child with exact parent session is accepted");
  assert.deepEqual(fresh[0].metrics.input, { value: 13, provenance: "reported" });
  writeSession("estimated_run", 0, `${JSON.stringify({ type: "session", id: "estimated-child" })}\n${JSON.stringify({ type: "message", id: "abcdef11", message: { role: "assistant", usage: usage(13, estimatedCost) } })}\n`);
  const estimated = await collectDirectBuilders({ entries: [entry("estimated_run", [0])], parentSessionFile: parent });
  assert.deepEqual(estimated[0].metrics.cost, { value: 1, provenance: "estimated" });
  writeSession("zero_categories", 0, `${JSON.stringify({ type: "session", id: "zero-categories" })}\n${JSON.stringify({ type: "message", id: "abcdef13", message: { role: "assistant", usage: {
    input: 13, output: 2, cacheRead: 0, cacheWrite: 0, cost: { input: 0.4, output: 0.6, cacheRead: 0, cacheWrite: 0, total: 1, totalFromProvider: false },
  } } })}\n`);
  const zeroCategories = await collectDirectBuilders({ entries: [entry("zero_categories", [0])], parentSessionFile: parent });
  assert.deepEqual(zeroCategories[0].metrics.cost, { value: 1, provenance: "estimated" }, "unused zero-token categories may have zero estimated cost");
  for (const cost of [
    { ...estimatedCost, totalFromProvider: undefined },
    { ...estimatedCost, total: 0 },
    { ...estimatedCost, output: 0 },
    { ...estimatedCost, total: 1.01 },
  ]) {
    writeSession("invalid_cost", 0, `${JSON.stringify({ type: "session", id: "invalid-cost-child" })}\n${JSON.stringify({ type: "message", id: "abcdef12", message: { role: "assistant", usage: usage(13, cost) } })}\n`);
    const invalid = await collectDirectBuilders({ entries: [entry("invalid_cost", [0])], parentSessionFile: parent });
    assert.deepEqual(invalid[0].metrics.cost, null, "invalid estimated cost is missing");
  }
  const badParent = writeSession("badparent", 0, `${JSON.stringify({ type: "session", id: "bad-child", parentSession: join(temp, "other.jsonl") })}\n${JSON.stringify({ type: "message", id: "abcdef02", message: { role: "assistant", usage: usage(13) } })}\n`);
  assert.equal(badParent.endsWith("session.jsonl"), true);
  assert.deepEqual(await collectDirectBuilders({ entries: [entry("badparent", [0], { context: "fresh" })], parentSessionFile: parent }), [], "contradictory parent is omitted");
  writeSession("shared", 0, session("shared-child", 13));
  assert.deepEqual(await collectDirectBuilders({ entries: [entry("shared", [0])], parentSessionFile: parent, parentEntryIds: ["12345678"] }), [], "child entry ID shared with parent is omitted");
  for (const [runId, childEntries] of [
    ["duplicate-ids", `${JSON.stringify({ type: "session", id: "duplicate-child" })}\n${JSON.stringify({ type: "message", id: "abcdef03", message: { role: "assistant", usage: usage(1) } })}\n${JSON.stringify({ type: "message", id: "abcdef03", message: { role: "assistant", usage: usage(2) } })}\n`],
    ["missing-id", `${JSON.stringify({ type: "session", id: "missing-child" })}\n${JSON.stringify({ type: "message", message: { role: "assistant", usage: usage(1) } })}\n`],
  ]) {
    writeSession(runId, 0, childEntries);
    assert.deepEqual(await collectDirectBuilders({ entries: [entry(runId, [0])], parentSessionFile: parent }), [], `${runId} omitted`);
  }
  assert.deepEqual(await collectDirectBuilders({ entries: [entry("fresh_run", [0], { context: "fork" })], parentSessionFile: parent }), []);
  assert.deepEqual(await collectDirectBuilders({ entries: [entry("fresh_run", [0], { context: "mixed" })], parentSessionFile: parent }), []);
  assert.deepEqual(await collectDirectBuilders({ entries: [entry("fresh_run", [0], { context: "fresh" }), entry("fresh_run", [0])], parentSessionFile: parent }), [], "conflicting duplicate contexts are ambiguous");

  for (const invalidContext of ["fork", "mixed"]) {
    for (const references of [
      [entry("fresh_run", [0], { context: "fresh" }), entry("fresh_run", [0], { context: invalidContext })],
      [entry("fresh_run", [0], { context: invalidContext }), entry("fresh_run", [0], { context: "fresh" })],
    ]) {
      let conflictingOpens = 0;
      const conflictFs = { ...fsp, open: async (...args) => { conflictingOpens++; return fsp.open(...args); } };
      assert.deepEqual(await collectDirectBuilders({ entries: references, parentSessionFile: parent, fs: conflictFs }), []);
      assert.equal(conflictingOpens, 0, `fresh/${invalidContext} conflict must not open file in either order`);
    }
  }

  const repeatedFresh = await collectDirectBuilders({
    entries: [entry("fresh_run", [0], { context: "fresh" }), entry("fresh_run", [0], { context: "fresh" })],
    parentSessionFile: parent,
  });
  assert.equal(repeatedFresh.length, 1, "identical fresh references are deduplicated");
  assert.deepEqual(await collectDirectBuilders({
    entries: [entry("fresh_run", [0], { context: "fresh" }), entry("fresh_run", [0], { context: "fork" }), entry("fresh_run", [0], { context: "fresh" })],
    parentSessionFile: parent,
  }), [], "later matching fresh references cannot rehabilitate an ambiguous identity");

  let opened = 0;
  const trackedFs = { ...fsp, open: async (...args) => { opened++; return fsp.open(...args); } };
  assert.deepEqual(await collectDirectBuilders({ entries: [entry("opaque_run", [0], { toolName: "other" })], parentSessionFile: parent, fs: trackedFs }), []);
  assert.equal(opened, 0, "other tool result must not open file");
  assert.deepEqual(await collectDirectBuilders({ entries: [{ type: "message", message: { role: "assistant", toolName: "subagent", details: { runId: "opaque_run", results: [{ index: 0 }] } } }], parentSessionFile: parent, fs: trackedFs }), []);
  assert.equal(opened, 0, "non-toolResult must not open file");
  assert.deepEqual(await collectDirectBuilders({ entries: [entry("opaque_run", [0])], parentSessionFile: parent, fs: trackedFs, noFollow: null }), []);
  assert.equal(opened, 0, "missing O_NOFOLLOW must refuse before opening");

  for (const [runId, index, content] of [
    ["noheader", 0, `${JSON.stringify({ type: "message", id: "12345678", message: { role: "assistant", usage: usage(3) } })}\n`],
    ["badheader", 0, `${JSON.stringify({ type: "session", id: "" })}\n${JSON.stringify({ type: "message", message: { role: "assistant", usage: usage(3) } })}\n`],
    ["forked", 0, `${JSON.stringify({ type: "session", id: "child", parentSession: "parent" })}\n${JSON.stringify({ type: "message", message: { role: "assistant", usage: usage(3) } })}\n`],
    ["invalid", 0, `${JSON.stringify({ type: "session", id: "child" })}\n{broken\n`],
  ]) {
    writeSession(runId, index, content);
    assert.deepEqual(await collectDirectBuilders({ entries: [entry(runId, [index])], parentSessionFile: parent }), [], `${runId} omitted`);
  }
  assert.deepEqual(await collectDirectBuilders({ entries: [entry("missing", [0])], parentSessionFile: parent }), [], "foreign/missing reference omitted");
  const huge = writeSession("huge", 0, "x".repeat(16 * 1024 * 1024 + 1));
  assert.deepEqual(await collectDirectBuilders({ entries: [entry("huge", [0])], parentSessionFile: parent }), []);
  const linkTarget = writeSession("symlink", 0, session("child"));
  const link = join(parentBase, "symlink", "run-0", "session.jsonl");
  rmSync(link); symlinkSync(linkTarget, link);
  assert.deepEqual(await collectDirectBuilders({ entries: [entry("symlink", [0])], parentSessionFile: parent }), []);
  assert.deepEqual(await collectDirectBuilders({ entries: [entry("opaque_run", [-1, 0.5])], parentSessionFile: parent }), []);

  let guardedOpens = 0;
  const guardFs = { ...fsp, open: async (...args) => { guardedOpens++; return fsp.open(...args); } };
  const noReference = entry("opaque_run", [0]);
  delete noReference.message.details.results[0].sessionFile;
  assert.deepEqual(await collectDirectBuilders({ entries: [noReference], parentSessionFile: parent, fs: guardFs }), []);
  assert.equal(guardedOpens, 0, "missing explicit reference must not open derived path");
  const foreignReference = entry("opaque_run", [0]);
  foreignReference.message.details.results[0].sessionFile = writeSession("foreign", 0, session("foreign"));
  assert.deepEqual(await collectDirectBuilders({ entries: [foreignReference], parentSessionFile: parent, fs: guardFs }), []);
  assert.equal(guardedOpens, 0, "foreign explicit reference must not open");
  const contradictory = entry("opaque_run", [0]);
  contradictory.message.details.results[0].index = 1;
  assert.deepEqual(await collectDirectBuilders({ entries: [contradictory], parentSessionFile: parent, fs: guardFs }), []);
  assert.equal(guardedOpens, 0, "mismatching explicit reference must not open");
});
