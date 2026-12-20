import { createUsageSnapshot, costFromCarriers } from "./usage-accounting.mjs";
import { createUsageStore } from "./usage-store.mjs";
import { collectDirectBuilders } from "./usage-builders.mjs";

const record = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const entryId = (value) => typeof value === "string" &&
  (/^[0-9a-f]{8}$/i.test(value) || /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value));
const usable = (value) => typeof value === "number" && Number.isFinite(value) && value >= 0;

function collectMetrics(entries) {
  const carriers = [];
  let incomplete = false;
  let toolResultCount = 0;
  for (const entry of entries) {
    if (!record(entry)) continue;
    let usage;
    if (entry.type === "message" && record(entry.message)) {
      if (entry.message.role === "assistant") {
        if (entry.message.usage === undefined || entry.message.usage === null) incomplete = true;
        else { usage = entry.message.usage; carriers.push(usage); }
      } else if (entry.message.role === "toolResult" && entry.message.toolName !== "subagent" && entry.message.usage !== undefined && entry.message.usage !== null) {
        toolResultCount++;
        carriers.push(entry.message.usage);
      }
    } else if (entry.type === "usage") {
      if (entry.usage === undefined || entry.usage === null) incomplete = true;
      else carriers.push(entry.usage);
    } else if ((entry.type === "compaction" || entry.type === "branch_summary") && entry.usage !== undefined && entry.usage !== null) {
      carriers.push(entry.usage);
    }
  }
  const ambiguous = toolResultCount > 0 && carriers.length > 1;
  const fields = ["input", "output", "cacheRead", "cacheWrite"];
  const metrics = {};
  for (const field of fields) {
    if (!carriers.length || incomplete || ambiguous || carriers.some((usage) => !record(usage) || !usable(usage[field]))) {
      metrics[field] = null;
    } else {
      const value = carriers.reduce((sum, usage) => sum + usage[field], 0);
      metrics[field] = Number.isFinite(value) ? { value, provenance: "reported" } : null;
    }
  }
  metrics.cost = costFromCarriers(carriers, incomplete, ambiguous);
  return metrics;
}

function readCurrentSession(ctx) {
  const manager = ctx.sessionManager;
  const header = manager?.getHeader?.();
  const entries = manager?.getEntries?.();
  const sessionId = manager?.getSessionId?.();
  if (!record(header) || typeof header.id !== "string" || !header.id.trim() ||
      (Object.hasOwn(header, "parentSession") && header.parentSession !== undefined) ||
      sessionId !== header.id || !Array.isArray(entries)) throw new Error("La identidad de sesión no es verificable o la sesión es un fork");
  const seen = new Set();
  for (const entry of entries) {
    if (!record(entry) || !entryId(entry.id) || seen.has(entry.id)) throw new Error("Entradas de sesión inválidas o IDs repetidos");
    seen.add(entry.id);
  }
  return { sessionId: header.id, entries };
}

export default function usagePi(pi) {
  pi.registerCommand("flucastr-usage", {
    description: "Guardar o listar instantáneas de uso de Flucastr",
    handler: async (args, ctx) => {
      const command = (args ?? "").trim();
      if (command === "list") {
        try {
          const store = createUsageStore({ home: ctx.homeDir ?? process.env.HOME, projectPath: ctx.cwd ?? process.cwd() });
          const snapshots = await store.list();
          if (!snapshots.length) { ctx.ui.notify("Sin instantáneas de uso para este proyecto.", "info"); return; }
          const formatMetrics = (metrics) => Object.entries(metrics).map(([name, value]) =>
            `${name}=${value.status === "missing" ? "ausente" : `${value.value} (${value.status})`}`).join(", ");
          const rows = snapshots.map((s) => `#${s.reference} [${s.builderCoverage}] ${formatMetrics(s.metrics)}` +
            (s.version === 2 ? `; builders=${s.builders.map((builder) => `${builder.id} {${formatMetrics(builder.metrics)}}`).join("; ") || "ninguno"}` : ""));
          ctx.ui.notify(rows.join("\n"), "info");
        } catch (error) { ctx.ui.notify(`No se pudo listar: ${String(error)}`, "error"); }
        return;
      }
      if (command !== "save") { ctx.ui.notify("Uso: /flucastr-usage save | list", "warning"); return; }
      try {
        const { sessionId, entries } = readCurrentSession(ctx);
        const metrics = collectMetrics(entries);
        const builders = await collectDirectBuilders({ entries, parentSessionFile: ctx.sessionManager?.getSessionFile?.(), parentEntryIds: entries.map((entry) => entry.id) });
        const store = createUsageStore({ home: ctx.homeDir ?? process.env.HOME, projectPath: ctx.cwd ?? process.cwd() });
        const prior = await store.list();
        const sameSession = prior.filter((s) => s.sessionId === sessionId);
        const reference = sameSession.length ? Math.max(...sameSession.map((s) => s.reference)) + 1 : 0;
        if (!Number.isSafeInteger(reference)) throw new Error("Snapshot reference exhausted");
        const snapshot = createUsageSnapshot({ version: 2, sessionId, reference, builderCoverage: "incomplete", metrics, builders });
        const result = await store.save(snapshot);
        ctx.ui.notify(`Instantánea guardada (sesión ${result.sessionId}, referencia ${result.reference}); cobertura de builders incompleta.`, "info");
      } catch (error) {
        ctx.ui.notify(`No se pudo guardar la instantánea: ${String(error)}. No se confirmó el guardado.`, "error");
      }
    },
  });
}
