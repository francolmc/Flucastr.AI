import * as nodeFs from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import { createUsageSnapshot, USAGE_CONTRACT_VERSION, USAGE_CONTRACT_V2_VERSION, USAGE_METRICS } from "./usage-accounting.mjs";

const record = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const modeOf = (s) => s.mode & 0o777;
const uid = () => typeof process.getuid === "function" ? process.getuid() : undefined;

function normalize(snapshot) {
  if (!record(snapshot) || ![USAGE_CONTRACT_VERSION, USAGE_CONTRACT_V2_VERSION].includes(snapshot.version) || !record(snapshot.metrics)) {
    throw new TypeError("Invalid usage snapshot");
  }
  const convertMetrics = (source) => {
    if (!record(source)) throw new TypeError("Invalid usage metrics");
    const metrics = {};
    for (const name of USAGE_METRICS) {
      const metric = source[name];
      if (!record(metric)) throw new TypeError(`Invalid ${name} metric`);
      if (metric.status === "missing") metrics[name] = null;
      else if (["reported", "estimated"].includes(metric.status) && Number.isFinite(metric.value) && metric.value >= 0) {
        metrics[name] = { value: metric.value, provenance: metric.status };
      } else throw new TypeError(`Invalid ${name} metric`);
    }
    return metrics;
  };
  const input = {
    version: snapshot.version,
    sessionId: snapshot.sessionId,
    reference: snapshot.reference,
    builderCoverage: snapshot.builderCoverage,
    metrics: convertMetrics(snapshot.metrics),
  };
  if (snapshot.version === USAGE_CONTRACT_V2_VERSION) {
    if (!Array.isArray(snapshot.builders)) throw new TypeError("Invalid usage builders");
    input.builders = snapshot.builders.map((builder) => {
      if (!record(builder)) throw new TypeError("Invalid usage builder");
      return { id: builder.id, metrics: convertMetrics(builder.metrics) };
    });
  }
  return createUsageSnapshot(input);
}

function fileKey(snapshot) {
  return `${createHash("sha256").update(snapshot.sessionId).digest("hex")}-${String(snapshot.reference).padStart(16, "0")}.json`;
}

function checkOwner(stat, label) {
  const currentUid = uid();
  if (currentUid !== undefined && stat.uid !== currentUid) throw new Error(`${label} has unexpected owner`);
}

export function createUsageStore({ home, projectPath, fs = nodeFs } = {}) {
  if (typeof home !== "string" || !path.isAbsolute(home) || typeof projectPath !== "string" || !path.isAbsolute(projectPath)) {
    throw new TypeError("home and projectPath must be absolute paths");
  }
  home = path.resolve(home);
  const root = path.join(home, ".flucastr", "usage");
  const projectId = createHash("sha256").update(path.resolve(projectPath)).digest("hex");
  const directory = path.join(root, projectId);
  let queue = Promise.resolve();

  async function checkHomeAncestors() {
    const parsed = path.parse(home);
    let current = parsed.root;
    for (const part of home.slice(parsed.root.length).split(path.sep).filter(Boolean)) {
      const st = await fs.lstat(current);
      if (st.isSymbolicLink() || !st.isDirectory()) throw new Error(`Unsafe HOME path component: ${current}`);
      current = path.join(current, part);
    }
    const st = await fs.lstat(current);
    if (st.isSymbolicLink() || !st.isDirectory()) throw new Error("Unsafe HOME directory");
    checkOwner(st, "HOME directory");
  }

  async function checkedDir(create) {
    await checkHomeAncestors();
    let current = home;
    for (const part of [".flucastr", "usage", projectId]) {
      current = path.join(current, part);
      if (create) {
        try { await fs.mkdir(current, { mode: 0o700 }); }
        catch (error) { if (error.code !== "EEXIST") throw error; }
      }
      let st;
      try { st = await fs.lstat(current); }
      catch (error) { if (!create && error.code === "ENOENT") return false; throw error; }
      if (st.isSymbolicLink() || !st.isDirectory()) throw new Error(`Unsafe usage-store directory: ${current}`);
      checkOwner(st, "Usage-store directory");
      if ((modeOf(st) & 0o077) !== 0) throw new Error(`Usage-store directory permissions are not private: ${current}`);
    }
    return true;
  }

  async function runExclusive(action) {
    const result = queue.then(action, action);
    queue = result.catch(() => {});
    return result;
  }

  async function save(input) {
    return runExclusive(async () => {
      const snapshot = normalize(input);
      await checkedDir(true);
      const key = fileKey(snapshot);
      const target = path.join(directory, key);
      const lock = path.join(directory, ".write-lock");
      let handle;
      try { handle = await fs.open(lock, "wx", 0o600); }
      catch (error) {
        if (error.code === "EEXIST") throw new Error("Usage-store write outcome uncertain: another writer holds the lock", { cause: error });
        throw error;
      }
      let temp;
      let renameAttempted = false;
      let published = false;
      let failure;
      let result;
      try {
        const lockStat = await handle.stat();
        if (modeOf(lockStat) !== 0o600) throw new Error("Unsafe usage-store lock permissions");
        checkOwner(lockStat, "Usage-store lock");
        try {
          await fs.lstat(target);
          throw new Error("Snapshot already exists; refusing overwrite");
        } catch (error) { if (error.code !== "ENOENT") throw error; }
        temp = path.join(directory, `.tmp-${process.pid}-${createHash("sha256").update(`${Date.now()}-${Math.random()}`).digest("hex")}`);
        const out = await fs.open(temp, "wx", 0o600);
        try {
          await out.writeFile(`${JSON.stringify(snapshot)}\n`, "utf8");
          await out.sync();
        } finally { await out.close(); }
        renameAttempted = true;
        await fs.rename(temp, target);
        temp = undefined;
        published = true;
        const dirHandle = await fs.open(directory, "r");
        try { await dirHandle.sync(); } finally { await dirHandle.close(); }
        result = { saved: true, projectId, sessionId: snapshot.sessionId, reference: snapshot.reference };
      } catch (error) { failure = error; }

      const cleanupErrors = [];
      if (temp) {
        try { await fs.unlink(temp); } catch (error) { if (error.code !== "ENOENT") cleanupErrors.push(error); }
      }
      try { await handle.close(); } catch (error) { cleanupErrors.push(error); }
      try { await fs.unlink(lock); } catch (error) { cleanupErrors.push(error); }
      if (failure || cleanupErrors.length) {
        const cause = failure || cleanupErrors[0];
        if (renameAttempted || published) throw new Error("Usage-store write outcome uncertain after publication or rename attempt", { cause });
        if (failure && cleanupErrors.length) {
          throw new AggregateError([failure, ...cleanupErrors], "Usage-store write failed and cleanup was incomplete");
        }
        throw cause;
      }
      return result;
    });
  }

  async function list() {
    if (!(await checkedDir(false))) return [];
    const names = await fs.readdir(directory);
    const snapshots = [];
    for (const name of names.filter((n) => n.endsWith(".json")).sort()) {
      const target = path.join(directory, name);
      const st = await fs.lstat(target);
      if (st.isSymbolicLink() || !st.isFile()) throw new Error(`Unsafe usage-store record: ${name}`);
      checkOwner(st, "Usage-store record");
      if ((modeOf(st) & 0o077) !== 0) throw new Error(`Usage-store record is not private: ${name}`);
      const snapshot = normalize(JSON.parse(await fs.readFile(target, "utf8")));
      if (fileKey(snapshot) !== name) throw new Error(`Usage-store record identity mismatch: ${name}`);
      snapshots.push(snapshot);
    }
    return snapshots;
  }

  return Object.freeze({ save, list, projectId });
}
