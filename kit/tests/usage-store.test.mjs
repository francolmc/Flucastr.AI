import test from "node:test";
import assert from "node:assert/strict";
import os from "node:os";
import path from "node:path";
import fs from "node:fs/promises";
import { createUsageSnapshot } from "../extensions/usage-accounting.mjs";
import { createUsageStore } from "../extensions/usage-store.mjs";

function fixture(metrics = {}) {
  return createUsageSnapshot({ sessionId: "fake-session", reference: 1, builderCoverage: "complete", metrics });
}
async function temporary(t) {
  const home = await fs.mkdtemp(path.join(os.tmpdir(), "usage-store-test-"));
  t.after(() => fs.rm(home, { recursive: true, force: true }));
  return home;
}

test("persists complete contract snapshots separately per project without overwrite or path leakage", async (t) => {
  const home = await temporary(t);
  const a = createUsageStore({ home, projectPath: "/fictional/project-a" });
  const b = createUsageStore({ home, projectPath: "/fictional/project-b" });
  const snap = fixture({ input: { value: 12, provenance: "reported" }, output: { value: 4, provenance: "estimated" } });
  assert.deepEqual(await a.save(snap), { saved: true, projectId: a.projectId, sessionId: "fake-session", reference: 1 });
  await assert.rejects(a.save(snap), /already exists/);
  assert.deepEqual(await b.save(snap), { saved: true, projectId: b.projectId, sessionId: "fake-session", reference: 1 });
  assert.deepEqual(await a.list(), [snap]);
  assert.deepEqual(await b.list(), [snap]);
  const serialized = JSON.stringify(await a.list());
  assert.equal(serialized.includes("/fictional/project-a"), false);
  assert.equal(serialized.includes("fake extra text"), false);
});

test("stores v1 and v2 snapshots independently, round-trips sanitized builders, and preserves project isolation", async (t) => {
  const home = await temporary(t);
  const a = createUsageStore({ home, projectPath: "/fictional/project-a" });
  const b = createUsageStore({ home, projectPath: "/fictional/project-b" });
  const v1 = fixture({ input: { value: 8, provenance: "reported" } });
  const v2 = createUsageSnapshot({ version: 2, sessionId: "fake-session", reference: 2, builderCoverage: "incomplete",
    metrics: { input: { value: 9, provenance: "estimated" } },
    builders: [{ id: "a".repeat(64), metrics: { output: { value: 3, provenance: "reported" } }, prompt: "secret" }],
    route: "/fictional/project-a", response: "secret" });
  await a.save(v1);
  await a.save(v2);
  assert.deepEqual(await a.list(), [v1, v2]);
  assert.deepEqual(await b.list(), []);
  assert.equal(JSON.stringify(await a.list()).includes("secret"), false);
  assert.equal(JSON.stringify(await a.list()).includes("/fictional/project-a"), false);
  await assert.rejects(a.save(v2), /already exists/);
  assert.deepEqual(await a.list(), [v1, v2]);
});

test("drops unknown caller fields and rejects invalid snapshots without creating a record", async (t) => {
  const home = await temporary(t);
  const store = createUsageStore({ home, projectPath: "/fictional/project" });
  const polluted = { ...fixture(), conversation: "fake extra text", prompt: "fake prompt", route: "/fictional/project" };
  await store.save(polluted);
  const stored = await store.list();
  assert.equal(stored.length, 1);
  assert.equal(JSON.stringify(stored).includes("fake extra text"), false);
  assert.equal(JSON.stringify(stored).includes("fake prompt"), false);
  assert.equal(JSON.stringify(stored).includes("/fictional/project"), false);
  await assert.rejects(store.save({ ...fixture(), reference: -1 }), /Invalid snapshot/);
  assert.equal((await store.list()).length, 1);
});

test("rejects symlinked and insecure directories and reports injected I/O failure", async (t) => {
  const home = await temporary(t);
  const projectPath = "/fictional/project";
  const unsafe = createUsageStore({ home, projectPath });
  await fs.mkdir(path.join(home, ".flucastr"), { mode: 0o700 });
  const outside = await fs.mkdtemp(path.join(os.tmpdir(), "usage-outside-"));
  t.after(() => fs.rm(outside, { recursive: true, force: true }));
  await fs.symlink(outside, path.join(home, ".flucastr", "usage"));
  await assert.rejects(unsafe.save(fixture()), /Unsafe usage-store directory/);

  const insecureHome = await temporary(t);
  const insecureStore = createUsageStore({ home: insecureHome, projectPath });
  await fs.mkdir(path.join(insecureHome, ".flucastr"), { mode: 0o700 });
  await fs.mkdir(path.join(insecureHome, ".flucastr", "usage"), { mode: 0o700 });
  await fs.chmod(path.join(insecureHome, ".flucastr"), 0o755);
  await assert.rejects(insecureStore.save(fixture()), /permissions are not private/);

  const otherHome = await temporary(t);
  const failingFs = {
    ...fs,
    open: async (...args) => {
      const handle = await fs.open(...args);
      if (String(args[0]).startsWith(path.join(otherHome, ".flucastr", "usage")) && args[1] === "wx" && !String(args[0]).endsWith(".write-lock")) {
        return { ...handle, writeFile: async () => { throw Object.assign(new Error("injected EIO"), { code: "EIO" }); },
          close: () => handle.close(), stat: () => handle.stat(), sync: () => handle.sync() };
      }
      return handle;
    },
  };
  const store = createUsageStore({ home: otherHome, projectPath, fs: failingFs });
  await assert.rejects(store.save(fixture()), /injected EIO/);
  assert.deepEqual(await createUsageStore({ home: otherHome, projectPath }).list(), []);
});

test("serializes concurrent same-reference writes, preserves private modes, and survives reopening", async (t) => {
  const home = await temporary(t);
  const store = createUsageStore({ home, projectPath: "/fictional/project" });
  const snap = fixture();
  const outcomes = await Promise.allSettled([store.save(snap), store.save(snap)]);
  assert.equal(outcomes.filter((o) => o.status === "fulfilled").length, 1);
  assert.equal(outcomes.filter((o) => o.status === "rejected").length, 1);
  const reopened = createUsageStore({ home, projectPath: "/fictional/project" });
  assert.deepEqual(await reopened.list(), [snap]);
  const dir = path.join(home, ".flucastr", "usage", store.projectId);
  for (const directory of [path.join(home, ".flucastr"), path.join(home, ".flucastr", "usage"), dir]) {
    assert.equal((await fs.stat(directory)).mode & 0o077, 0);
  }
  const files = await fs.readdir(dir);
  const data = await fs.stat(path.join(dir, files.find((name) => name.endsWith(".json"))));
  assert.equal(data.mode & 0o077, 0);
});

test("detects symlinks in HOME ancestors", async (t) => {
  const base = await temporary(t);
  const realHome = path.join(base, "real-home");
  await fs.mkdir(realHome);
  const alias = path.join(base, "home-link");
  await fs.symlink(realHome, alias);
  const store = createUsageStore({ home: path.join(alias, "child"), projectPath: "/fictional/project" });
  await assert.rejects(store.save(fixture()), /Unsafe HOME path component/);
});

test("reports uncertain publication errors and preserves published data", async (t) => {
  const home = await temporary(t);
  const projectPath = "/fictional/project";
  const base = createUsageStore({ home, projectPath });
  let failDirectorySync = true;
  const failingFs = new Proxy(fs, {
    get(target, key) {
      if (key === "open") return async (...args) => {
        const handle = await fs.open(...args);
        if (failDirectorySync && args[1] === "r" && args[0] === path.join(home, ".flucastr", "usage", base.projectId)) {
          failDirectorySync = false;
          return { sync: async () => { throw Object.assign(new Error("injected post-rename EIO"), { code: "EIO" }); }, close: () => handle.close() };
        }
        return handle;
      };
      return Reflect.get(target, key);
    },
  });
  const store = createUsageStore({ home, projectPath, fs: failingFs });
  await assert.rejects(store.save(fixture()), /outcome uncertain after publication/);
  assert.deepEqual(await base.list(), [fixture()]);
});

test("reports uncertainty when rename publishes and then throws, preserving the record", async (t) => {
  const home = await temporary(t);
  const projectPath = "/fictional/project";
  const base = createUsageStore({ home, projectPath });
  const failingFs = new Proxy(fs, {
    get(target, key) {
      if (key === "rename") return async (...args) => {
        await fs.rename(...args);
        throw Object.assign(new Error("injected post-rename EIO"), { code: "EIO" });
      };
      return Reflect.get(target, key);
    },
  });
  const store = createUsageStore({ home, projectPath, fs: failingFs });
  await assert.rejects(store.save(fixture()), /outcome uncertain after publication or rename attempt/);
  assert.deepEqual(await base.list(), [fixture()]);
});

test("independent store instances do not overwrite concurrent records", async (t) => {
  const home = await temporary(t);
  const projectPath = "/fictional/project";
  const a = createUsageStore({ home, projectPath });
  const b = createUsageStore({ home, projectPath });
  const outcomes = await Promise.allSettled([a.save(fixture()), b.save(fixture())]);
  assert.equal(outcomes.filter((o) => o.status === "fulfilled").length, 1);
  assert.equal(outcomes.filter((o) => o.status === "rejected").length, 1);
  assert.equal((await a.list()).length, 1);
});

test("fails safely when a competing writer holds the lock", async (t) => {
  const home = await temporary(t);
  const store = createUsageStore({ home, projectPath: "/fictional/project" });
  await fs.mkdir(path.join(home, ".flucastr", "usage", store.projectId), { recursive: true, mode: 0o700 });
  await fs.writeFile(path.join(home, ".flucastr", "usage", store.projectId, ".write-lock"), "held", { mode: 0o600 });
  await assert.rejects(store.save(fixture()), /outcome uncertain/);
  assert.deepEqual(await store.list(), []);
});
