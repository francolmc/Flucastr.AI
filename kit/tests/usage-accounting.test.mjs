import test from "node:test";
import assert from "node:assert/strict";
import { createUsageSnapshot, differenceUsageSnapshots, costFromCarriers } from "../extensions/usage-accounting.mjs";

const snap = (reference, metrics, builderCoverage = "complete", extra = {}) => createUsageSnapshot({
  sessionId: "session-1", reference, builderCoverage, metrics, ...extra,
});

test("shared carrier cost calculation preserves reported, estimated, mixed, and fail-closed results", () => {
  const reported = { input: 2, output: 1, cacheRead: 0, cacheWrite: 0, cost: { total: 0, totalFromProvider: true } };
  const estimated = { input: 3, output: 0, cacheRead: 0, cacheWrite: 0,
    cost: { input: 0.3, output: 0, cacheRead: 0, cacheWrite: 0, total: 0.3, totalFromProvider: false } };
  assert.deepEqual(costFromCarriers([reported], false, false), { value: 0, provenance: "reported" });
  assert.deepEqual(costFromCarriers([estimated], false, false), { value: 0.3, provenance: "estimated" });
  assert.deepEqual(costFromCarriers([estimated, reported], false, false), { value: 0.3, provenance: "estimated" });
  assert.equal(costFromCarriers([], false, false), null);
  assert.equal(costFromCarriers([reported], true, false), null);
  assert.equal(costFromCarriers([reported], false, true), null);
  assert.equal(costFromCarriers([{ ...reported, cost: { total: 1 } }], false, false), null);
  assert.equal(costFromCarriers([{ ...estimated, cost: { ...estimated.cost, total: 1 } }], false, false), null);
  assert.equal(costFromCarriers([{ ...estimated, output: undefined }], false, false), null);
  assert.equal(costFromCarriers([{ ...estimated, cost: { ...estimated.cost, input: 0 } }], false, false), null);
});

test("calculates field-by-field accumulated deltas and survives JSON round-trip", () => {
  const before = snap(2, {
    input: { value: 10, provenance: "reported" }, output: { value: 4, provenance: "reported" },
    cacheRead: { value: 3, provenance: "reported" }, cacheWrite: { value: 2, provenance: "reported" },
    cost: { value: 0.25, provenance: "reported" },
  });
  const after = snap(5, {
    input: { value: 18, provenance: "reported" }, output: { value: 9, provenance: "reported" },
    cacheRead: { value: 11, provenance: "reported" }, cacheWrite: { value: 4, provenance: "reported" },
    cost: { value: 0.5, provenance: "reported" },
  });
  const result = differenceUsageSnapshots(JSON.parse(JSON.stringify(before)), after);
  assert.deepEqual(result.metrics, {
    input: { status: "reported", value: 8 }, output: { status: "reported", value: 5 },
    cacheRead: { status: "reported", value: 8 }, cacheWrite: { status: "reported", value: 2 },
    cost: { status: "reported", value: 0.25 },
  });
  assert.equal(result.calculable, true);
  assert.deepEqual(JSON.parse(JSON.stringify(result)), result);
});

test("preserves missing and estimated metrics and propagates incomplete builder coverage", () => {
  const before = snap(1, { input: { value: 5, provenance: "reported" }, output: { value: 2, provenance: "estimated" } });
  const after = snap(2, { input: { value: 8, provenance: "reported" }, output: { value: 7, provenance: "reported" } }, "incomplete");
  const result = differenceUsageSnapshots(before, after);
  assert.equal(result.builderCoverage, "incomplete");
  assert.deepEqual(result.metrics.input, { status: "reported", value: 3 });
  assert.deepEqual(result.metrics.output, { status: "estimated", value: 5 });
  for (const field of ["cacheRead", "cacheWrite", "cost"]) assert.deepEqual(result.metrics[field], { status: "missing" });
  assert.equal(Object.values(result.metrics).some((m) => m.status === "missing"), true);
});

test("rejects identity/order errors, decreasing counters, and invalid inputs without attribution", () => {
  const base = snap(1, { input: { value: 4, provenance: "reported" } });
  const otherSession = createUsageSnapshot({ sessionId: "session-2", reference: 2, builderCoverage: "complete" });
  assert.equal(differenceUsageSnapshots(base, otherSession).reason, "different-session");
  assert.equal(differenceUsageSnapshots(snap(2, {}), base).reason, "unordered-references");
  assert.equal(differenceUsageSnapshots(base, snap(2, { input: { value: 3, provenance: "reported" } })).reason, "decreasing-input");
  assert.equal(differenceUsageSnapshots(base, { ...base, metrics: { ...base.metrics, input: { status: "reported", value: NaN } } }).reason, "invalid-snapshot");
  assert.throws(() => snap(1, { input: { value: -1, provenance: "reported" } }), TypeError);
  assert.equal(differenceUsageSnapshots(base, base).calculable, false);
});

test("v2 snapshots isolate session and builder metrics, preserve missing/provenance, and reject unsafe builder input", () => {
  const idA = "a".repeat(64), idB = "b".repeat(64);
  const snapshot = createUsageSnapshot({ version: 2, sessionId: "session-v2", reference: 3, builderCoverage: "incomplete",
    metrics: { input: { value: 10, provenance: "estimated" } },
    builders: [{ id: idA, metrics: { output: { value: 4, provenance: "reported" } } }, { id: idB, metrics: {} }],
    prompt: "private", response: "private", route: "/private" });
  assert.equal(snapshot.version, 2);
  assert.equal(snapshot.builderCoverage, "incomplete");
  assert.deepEqual(snapshot.metrics.input, { status: "estimated", value: 10 });
  assert.deepEqual(snapshot.metrics.output, { status: "missing" });
  assert.deepEqual(snapshot.builders[0].metrics.output, { status: "reported", value: 4 });
  assert.deepEqual(snapshot.builders[1].metrics.input, { status: "missing" });
  assert.deepEqual(Object.keys(snapshot).sort(), ["builderCoverage", "builders", "metrics", "reference", "sessionId", "version"]);
  assert.equal(JSON.stringify(snapshot).includes("private"), false);
  assert.equal(JSON.stringify(snapshot).includes("/private"), false);
  assert.equal(differenceUsageSnapshots(snapshot, { ...snapshot, reference: 4 }).reason, "unsupported-v2-difference");
  assert.throws(() => createUsageSnapshot({ version: 2, sessionId: "s", reference: 0, builderCoverage: "complete", builders: [] }), TypeError);
  assert.throws(() => createUsageSnapshot({ version: 2, sessionId: "s", reference: 0, builderCoverage: "incomplete", builders: [{ id: "free text", metrics: {} }] }), TypeError);
  assert.throws(() => createUsageSnapshot({ version: 2, sessionId: "s", reference: 0, builderCoverage: "incomplete", builders: [{ id: idA, metrics: {} }, { id: idA, metrics: {} }] }), TypeError);
  assert.throws(() => createUsageSnapshot({ version: 2, sessionId: "s", reference: 0, builderCoverage: "incomplete", builders: [{ id: idA, metrics: { cost: { value: -1, provenance: "reported" } } }] }), TypeError);
});

test("snapshots and results omit unrelated prompts, responses, and free text", () => {
  const before = snap(1, {}, "complete", { prompt: "private prompt", response: "private answer", note: "free text" });
  const after = snap(2, {}, "complete", { prompt: "another prompt", response: "another answer" });
  const serialized = JSON.stringify({ before, result: differenceUsageSnapshots(before, after) });
  for (const secret of ["private prompt", "private answer", "free text", "another prompt", "another answer"]) {
    assert.equal(serialized.includes(secret), false);
  }
  assert.deepEqual(Object.keys(before).sort(), ["builderCoverage", "metrics", "reference", "sessionId", "version"]);
});
