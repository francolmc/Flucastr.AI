import * as nodeFs from "node:fs/promises";
import path from "node:path";
import { constants } from "node:fs";
import { createHash } from "node:crypto";
import { costFromCarriers } from "./usage-accounting.mjs";

const record = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const usable = (v) => typeof v === "number" && Number.isFinite(v) && v >= 0;
const runIdOk = (v) => typeof v === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(v);

function metricsFromEntries(entries) {
  const carriers = [];
  let incomplete = false;
  let toolResults = 0;
  for (const entry of entries) {
    if (!record(entry)) continue;
    if (entry.type === "message" && record(entry.message)) {
      const message = entry.message;
      if (message.role === "assistant") {
        if (!record(message.usage)) incomplete = true;
        else carriers.push(message.usage);
      } else if (message.role === "toolResult" && message.toolName !== "subagent" && record(message.usage)) {
        toolResults++;
        carriers.push(message.usage);
      }
    } else if (entry.type === "usage") {
      if (!record(entry.usage)) incomplete = true;
      else carriers.push(entry.usage);
    } else if (["compaction", "branch_summary"].includes(entry.type) && record(entry.usage)) carriers.push(entry.usage);
  }
  const ambiguous = toolResults > 0 && carriers.length > 1;
  const result = {};
  for (const field of ["input", "output", "cacheRead", "cacheWrite"]) {
    if (!carriers.length || incomplete || ambiguous || carriers.some((u) => !usable(u[field]))) result[field] = null;
    else {
      const value = carriers.reduce((sum, u) => sum + u[field], 0);
      result[field] = Number.isFinite(value) ? { value, provenance: "reported" } : null;
    }
  }
  result.cost = costFromCarriers(carriers, incomplete, ambiguous);
  return result;
}

function directReferences(entries) {
  const refs = [];
  for (const entry of entries) {
    const message = entry?.type === "message" ? entry.message : undefined;
    if (!record(message) || message.role !== "toolResult" || message.toolName !== "subagent") continue;
    const details = record(message.details) ? message.details : entry.details;
    if (!record(details) || !runIdOk(details.runId) || !Array.isArray(details.results)) continue;
    for (const item of details.results) {
      if (!record(item) || !Number.isSafeInteger(item.index) || item.index < 0 ||
          typeof item.sessionFile !== "string" ||
          (item.runId !== undefined && item.runId !== details.runId) ||
          (message.runId !== undefined && message.runId !== details.runId) ||
          (message.index !== undefined && message.index !== item.index)) continue;
      refs.push({ runId: details.runId, index: item.index, sessionFile: item.sessionFile, context: item.context });
    }
  }
  return refs;
}

async function readSafeSession(filename, expectedDir, runId, index, context, parentSessionFile, parentEntryIds, fs, noFollow) {
  if (!path.isAbsolute(filename) || path.normalize(filename) !== filename || !filename.endsWith(`${path.sep}session.jsonl`)) return null;
  const runDir = path.dirname(path.dirname(filename));
  if (path.dirname(runDir) !== expectedDir || path.basename(runDir) !== runId || !/^run-(0|[1-9][0-9]*)$/.test(path.basename(path.dirname(filename))) ||
      path.basename(path.dirname(filename)) !== `run-${index}`) return null;
  const parsed = path.parse(filename);
  let current = parsed.root;
  const parts = filename.slice(parsed.root.length).split(path.sep).filter(Boolean);
  for (const part of parts.slice(0, -1)) {
    if (part === "." || part === "..") return null;
    current = path.join(current, part);
    let st;
    try { st = await fs.lstat(current); } catch { return null; }
    if (st.isSymbolicLink() || !st.isDirectory()) return null;
  }
  if (!Number.isInteger(noFollow)) return null;
  let handle;
  try {
    handle = await fs.open(filename, constants.O_RDONLY | noFollow);
    const st = await handle.stat();
    if (!st.isFile() || st.size > 16 * 1024 * 1024) return null;
    const text = await handle.readFile("utf8");
    const lines = text.split("\n").filter(Boolean);
    if (!lines.length) return null;
    const entries = [];
    for (const line of lines) {
      let value;
      try { value = JSON.parse(line); } catch { return null; }
      entries.push(value);
    }
    const header = entries[0];
    if (!record(header) || header.type !== "session" || typeof header.id !== "string" || !header.id.trim()) return null;
    const hasParent = Object.hasOwn(header, "parentSession") && header.parentSession !== undefined;
    if (hasParent) {
      if (context !== "fresh" || header.parentSession !== parentSessionFile) return null;
    } else if (context === "fork" || context === "mixed") return null;
    const seenIds = new Set();
    for (const entry of entries.slice(1)) {
      if (!record(entry) || !/^(?:[0-9a-f]{8}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test(entry.id ?? "") ||
          seenIds.has(entry.id) || parentEntryIds.has(entry.id)) return null;
      seenIds.add(entry.id);
    }
    return metricsFromEntries(entries);
  } catch { return null; }
  finally { await handle?.close().catch(() => {}); }
}

/** Collect only direct, unambiguous child references; all unverifiable records are omitted. */
export async function collectDirectBuilders({ entries, parentSessionFile, parentEntryIds = [], fs = nodeFs, noFollow = constants.O_NOFOLLOW } = {}) {
  if (!Array.isArray(entries) || typeof parentSessionFile !== "string" || !path.isAbsolute(parentSessionFile) || !parentSessionFile.endsWith(".jsonl")) return [];
  if (!Array.isArray(parentEntryIds) || parentEntryIds.some((id) => typeof id !== "string") || new Set(parentEntryIds).size !== parentEntryIds.length) return [];
  const parentIds = new Set(parentEntryIds);
  const expectedDir = path.resolve(parentSessionFile.slice(0, -".jsonl".length));
  const refs = directReferences(entries);
  const byIdentity = new Map();
  for (const ref of refs) {
    const identity = `${ref.runId}\0${ref.index}`;
    const existing = byIdentity.get(identity);
    if (!byIdentity.has(identity)) {
      byIdentity.set(identity, ref.context === "fork" || ref.context === "mixed" ? null : ref);
    } else if (existing && (ref.context === "fork" || ref.context === "mixed" ||
        existing.sessionFile !== ref.sessionFile || existing.context !== ref.context)) {
      byIdentity.set(identity, null);
    }
  }
  const builders = [];
  for (const ref of byIdentity.values()) {
    if (!ref) continue;
    const filename = path.join(expectedDir, ref.runId, `run-${ref.index}`, "session.jsonl");
    if (path.resolve(ref.sessionFile) !== filename || ref.sessionFile !== filename) continue;
    const metrics = await readSafeSession(ref.sessionFile, expectedDir, ref.runId, ref.index, ref.context, parentSessionFile, parentIds, fs, noFollow);
    if (!metrics) continue;
    const id = createHash("sha256").update(`${ref.runId}\0${ref.index}`).digest("hex");
    builders.push({ id, metrics });
  }
  return builders;
}
