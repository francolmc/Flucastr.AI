import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createUsageSnapshot, costFromCarriers } from "../extensions/usage-accounting.mjs";
import { createUsageStore } from "../extensions/usage-store.mjs";
import { collectDirectBuilders } from "../extensions/usage-builders.mjs";

const kit = resolve(new URL("..", import.meta.url).pathname);
const temp = mkdtempSync(join(tmpdir(), "flucastr-usage-pi-"));
const launcher = join(kit, "bin/flucastr");
const fakeBin = join(temp, "bin");
const capture = join(temp, "launcher-args");
mkdirSync(fakeBin);
for (const tool of ["pi", "claude", "codex"]) {
  const file = join(fakeBin, tool);
  writeFileSync(file, `#!/bin/sh\nprintf '%s\\n' "$@" > "$CAPTURE"\n`);
  spawnSync("chmod", ["+x", file]);
}
const home = join(temp, "home");
mkdirSync(home, { mode: 0o700 });
const env = { ...process.env, HOME: home, PATH: `${fakeBin}:${process.env.PATH}`, CAPTURE: capture };
const run = (tool, args = []) => spawnSync(launcher, [tool, ...args], { encoding: "utf8", env });
const extensionPath = join(kit, "extensions/usage-pi.ts");
const originalHome = process.env.HOME;

function fixtureEntries(carriers = []) {
  return carriers.map((usage, i) => ({ type: "message", id: `${String(i + 1).padStart(8, "0")}`, parentId: null,
    message: { role: "assistant", usage } }));
}
function usage(input = 1, cost = 0.1) {
  return { input, output: 2, cacheRead: 3, cacheWrite: 4, cost: { total: cost, totalFromProvider: true } };
}
function estimatedUsage(input = 1, total = 1) {
  return { input, output: 2, cacheRead: 3, cacheWrite: 4, cost: {
    input: total * 0.1, output: total * 0.2, cacheRead: total * 0.3, cacheWrite: total * 0.4, total, totalFromProvider: false,
  } };
}

test("planner-only load; explicit save/list computes verified session carriers and safe failures", async (t) => {
  t.after(() => { if (originalHome === undefined) delete process.env.HOME; else process.env.HOME = originalHome; rmSync(temp, { recursive: true, force: true }); });
  process.env.HOME = home;
  assert.equal(run("pi").status, 0);
  assert.equal(readFileSync(capture, "utf8").split("\n").filter(x => x === extensionPath).length, 1);
  assert.equal(existsSync(join(home, ".flucastr/usage")), false);
  assert.equal(run("pi", ["builder", "B51.5"]).status, 0);
  assert.equal(readFileSync(capture, "utf8").includes(extensionPath), false);
  for (const tool of ["claude", "codex"]) {
    assert.equal(run(tool).status, 0);
    assert.equal(readFileSync(capture, "utf8").includes(extensionPath), false);
    assert.equal(run(tool, ["builder", "B51.5"]).status, 0);
    assert.equal(readFileSync(capture, "utf8").includes(extensionPath), false);
  }

  const original = readFileSync(extensionPath, "utf8");
  const source = original
    .replace(/^import \{ createUsageSnapshot, costFromCarriers \} from "\.\/usage-accounting\.mjs";\s*/m, "const createUsageSnapshot = globalThis.__createUsageSnapshot;\nconst costFromCarriers = globalThis.__costFromCarriers;\n")
    .replace(/^import \{ createUsageStore \} from "\.\/usage-store\.mjs";\s*/m, "const createUsageStore = globalThis.__createUsageStore;\n")
    .replace(/^import \{ collectDirectBuilders \} from "\.\/usage-builders\.mjs";\s*/m, "const collectDirectBuilders = globalThis.__collectDirectBuilders;\n");
  assert.notEqual(source, original);
  globalThis.__createUsageSnapshot = createUsageSnapshot;
  globalThis.__costFromCarriers = costFromCarriers;
  globalThis.__createUsageStore = createUsageStore;
  globalThis.__collectDirectBuilders = collectDirectBuilders;
  t.after(() => { delete globalThis.__createUsageSnapshot; delete globalThis.__costFromCarriers; delete globalThis.__createUsageStore; delete globalThis.__collectDirectBuilders; });
  const { default: register } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);
  const commandMap = new Map();
  const pi = { registerCommand: (name, command) => commandMap.set(name, command) };
  register(pi);
  assert.deepEqual([...commandMap.keys()], ["flucastr-usage"]);
  const projectPath = join(temp, "project");
  mkdirSync(projectPath);
  const notices = [];
  const ctx = { cwd: projectPath, homeDir: home, ui: { notify: (...args) => notices.push(args) } };
  let entries = fixtureEntries([usage(11, 0.12), usage(6, 0.08)]);
  ctx.sessionManager = { getHeader: () => ({ type: "session", id: "session-test" }), getSessionId: () => "session-test", getEntries: () => entries };
  const command = commandMap.get("flucastr-usage");
  assert.equal(existsSync(join(home, ".flucastr/usage")), false, "registration must not capture or create storage");
  await command.handler("save", ctx);
  let rows = await createUsageStore({ home, projectPath }).list();
  assert.equal(rows.length, 1);
  assert.deepEqual(rows[0].metrics, {
    input: { status: "reported", value: 17 }, output: { status: "reported", value: 4 },
    cacheRead: { status: "reported", value: 6 }, cacheWrite: { status: "reported", value: 8 }, cost: { status: "reported", value: 0.2 },
  });
  assert.equal(rows[0].builderCoverage, "incomplete");
  await command.handler("list", ctx);
  assert.match(notices.at(-1)[0], /#0/);
  await command.handler("save", ctx);
  rows = await createUsageStore({ home, projectPath }).list();
  assert.equal(rows[1].reference, 1);

  // One toolResult carrier is counted; when paired with another carrier it is ambiguous.
  entries = [{ type: "message", id: "11111111", message: { role: "toolResult", usage: usage(9) } }];
  await command.handler("save", ctx);
  rows = await createUsageStore({ home, projectPath }).list();
  assert.deepEqual(rows[2].metrics.input, { status: "reported", value: 9 });
  entries = [...fixtureEntries([usage()]), { type: "message", id: "22222222", message: { role: "toolResult", usage: usage() } }];
  await command.handler("save", ctx);
  rows = await createUsageStore({ home, projectPath }).list();
  assert.ok(Object.values(rows[3].metrics).every((metric) => metric.status === "missing"));

  // Missing/invalid counters and unprovenanced cost remain missing, never zero.
  entries = [{ type: "message", id: "33333333", message: { role: "assistant", usage: { input: 3, output: -1, cacheRead: 0, cacheWrite: 0, cost: { total: 0 } } } },
    { type: "usage", id: "44444444", usage: usage(2) }];
  await command.handler("save", ctx);
  rows = await createUsageStore({ home, projectPath }).list();
  assert.deepEqual(rows[4].metrics.input, { status: "reported", value: 5 });
  assert.deepEqual(rows[4].metrics.output, { status: "missing" });
  assert.deepEqual(rows[4].metrics.cost, { status: "missing" });
  entries = fixtureEntries([estimatedUsage(10), usage(20, 0)]);
  await command.handler("save", ctx);
  rows = await createUsageStore({ home, projectPath }).list();
  assert.deepEqual(rows[5].metrics.cost, { status: "estimated", value: 1 }, "mixed verified estimate and reported zero are estimated and summed once");
  entries = fixtureEntries([estimatedUsage(10), estimatedUsage(20, 2)]);
  await command.handler("save", ctx);
  rows = await createUsageStore({ home, projectPath }).list();
  assert.deepEqual(rows[6].metrics.cost, { status: "estimated", value: 3 });
  entries = fixtureEntries([{ input: 10, output: 20, cacheRead: 0, cacheWrite: 0, cost: {
    input: 0.3, output: 0.7, cacheRead: 0, cacheWrite: 0, total: 1, totalFromProvider: false,
  } }]);
  await command.handler("save", ctx);
  rows = await createUsageStore({ home, projectPath }).list();
  assert.deepEqual(rows[7].metrics.cost, { status: "estimated", value: 1 }, "unused zero-token categories may have zero estimated cost");
  const invalidEstimates = [
    { ...estimatedUsage(), cost: { ...estimatedUsage().cost, totalFromProvider: undefined } },
    { ...estimatedUsage(), cost: { ...estimatedUsage().cost, total: 0 } },
    { ...estimatedUsage(), output: 0 },
    { ...estimatedUsage(), cost: { ...estimatedUsage().cost, cacheWrite: 0 } },
    { ...estimatedUsage(), cost: { ...estimatedUsage().cost, total: 1.01 } },
  ];
  for (const invalid of invalidEstimates) {
    entries = fixtureEntries([invalid]);
    await command.handler("save", ctx);
    rows = await createUsageStore({ home, projectPath }).list();
    assert.deepEqual(rows.at(-1).metrics.cost, { status: "missing" });
  }
  entries = [{ type: "compaction", id: "55555555", usage: usage(12, 0.34) }];
  await command.handler("save", ctx);
  rows = await createUsageStore({ home, projectPath }).list();
  assert.deepEqual(rows.at(-1).metrics, {
    input: { status: "reported", value: 12 }, output: { status: "reported", value: 2 },
    cacheRead: { status: "reported", value: 3 }, cacheWrite: { status: "reported", value: 4 }, cost: { status: "reported", value: 0.34 },
  });
  entries = [{ type: "branch_summary", id: "66666666", usage: usage(4) }];
  await command.handler("save", ctx);
  rows = await createUsageStore({ home, projectPath }).list();
  assert.deepEqual(rows.at(-1).metrics.input, { status: "reported", value: 4 });
  entries = [{ type: "message", id: "77777777", message: { role: "assistant" } }];
  await command.handler("save", ctx);
  rows = await createUsageStore({ home, projectPath }).list();
  assert.ok(Object.values(rows.at(-1).metrics).every((metric) => metric.status === "missing"));
  assert.equal(JSON.stringify(rows).includes(projectPath), false);

  const count = rows.length;
  const duplicateId = "88888888";
  entries = [
    { type: "message", id: duplicateId, message: { role: "assistant", usage: usage() } },
    { type: "message", id: duplicateId, message: { role: "assistant", usage: usage() } },
  ];
  await command.handler("save", ctx);
  assert.match(notices.at(-1)[0], /No se confirmó/);
  assert.equal((await createUsageStore({ home, projectPath }).list()).length, count);
  ctx.sessionManager = {
    getHeader: () => ({ id: "session-test", parentSession: undefined }),
    getSessionId: () => "session-test",
    getEntries: () => fixtureEntries([usage()]),
  };
  await command.handler("save", ctx);
  rows = await createUsageStore({ home, projectPath }).list();
  assert.equal(rows.length, count + 1, "own parentSession: undefined is treated as absent");
  assert.equal(rows.at(-1).builderCoverage, "incomplete");
  assert.deepEqual(rows.at(-1).metrics.input, { status: "reported", value: 1 });

  for (const parentSession of ["", null, { malformed: true }, "/private/path"]) {
    ctx.sessionManager = {
      getHeader: () => ({ id: "session-test", parentSession }),
      getSessionId: () => "session-test",
      getEntries: () => [],
    };
    await command.handler("save", ctx);
    assert.match(notices.at(-1)[0], /No se confirmó/);
    assert.equal((await createUsageStore({ home, projectPath }).list()).length, count + 1);
  }
  for (const badManager of [
    { getHeader: () => ({ id: "session-test" }), getSessionId: () => "different", getEntries: () => [] },
    { getHeader: () => ({ id: "session-test" }), getSessionId: () => "session-test", getEntries: () => [{ id: "bad-id" }, { id: "bad-id" }] },
  ]) {
    ctx.sessionManager = badManager;
    await command.handler("save", ctx);
    assert.match(notices.at(-1)[0], /No se confirmó/);
    assert.equal((await createUsageStore({ home, projectPath }).list()).length, count + 1);
  }
  ctx.sessionManager = {
    getHeader: () => ({ id: "session-test" }), getSessionId: () => "session-test", getEntries: () => [],
  };
  await command.handler("save", ctx);
  assert.equal((await createUsageStore({ home, projectPath }).list()).length, count + 2, "absent parentSession preserves ordinary capture");
  // End-to-end v2 keeps parent and direct-builder metrics independent.
  const builderProject = join(temp, "builder-project");
  mkdirSync(builderProject);
  ctx.cwd = builderProject;
  const parentFile = join(temp, "parent-session.jsonl");
  const childFile = join(temp, "parent-session", "run_opaque", "run-0", "session.jsonl");
  mkdirSync(join(temp, "parent-session", "run_opaque", "run-0"), { recursive: true });
  writeFileSync(childFile, `${JSON.stringify({ type: "session", version: 3, id: "child-session", parentSession: parentFile })}\n${JSON.stringify({ type: "message", id: "12345678", message: { role: "assistant", usage: usage(31, 0.7) } })}\n`);
  entries = [...fixtureEntries([usage(5, 0.2)]),
    { type: "message", id: "99999999", message: { role: "toolResult", toolName: "subagent", usage: usage(800), details: { runId: "run_opaque", results: [
      { index: 0, sessionFile: childFile, context: "fresh" }, { index: 0, sessionFile: childFile, context: "fresh" },
    ] } } }];
  ctx.sessionManager = { getHeader: () => ({ id: "session-v2" }), getSessionId: () => "session-v2", getEntries: () => entries, getSessionFile: () => parentFile };
  assert.equal((await collectDirectBuilders({ entries, parentSessionFile: parentFile })).length, 1);
  await command.handler("save", ctx);
  const v2Rows = await createUsageStore({ home, projectPath: builderProject }).list();
  assert.equal(v2Rows[0].version, 2);
  assert.deepEqual(v2Rows[0].metrics.input, { status: "reported", value: 5 }, "aggregated subagent toolResult usage is excluded from parent totals");
  assert.equal(v2Rows[0].builders.length, 1, JSON.stringify(v2Rows[0]));
  assert.deepEqual(v2Rows[0].builders[0].metrics.input, { status: "reported", value: 31 });
  assert.equal(JSON.stringify(v2Rows).includes(childFile), false);
  await command.handler("list", ctx);
  assert.match(notices.at(-1)[0], new RegExp(v2Rows[0].builders[0].id));
  assert.match(notices.at(-1)[0], /input=31 \(reported\)/);
  assert.equal(notices.at(-1)[0].includes(childFile), false);
  console.log("PASS: explicit-only session capture, planner-only integration, carrier totals and ambiguity, missing/invalid/provenance handling, fork/identity refusal, list, privacy, references, and v2 direct-builder separation");
});
