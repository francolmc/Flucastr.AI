/**
 * Pure, JSON-safe usage contract (version 1). Snapshots contain only the
 * explicit session identity, monotonically ordered reference, five usage
 * metrics, metric provenance, and builder-coverage completeness.
 * Metric inputs are { value: finite non-negative number, provenance:
 * "reported" | "estimated" }; null/omission means unavailable. Costs are
 * reported usage data, not an invoice. No aggregation is performed.
 */
export const USAGE_CONTRACT_VERSION = 1;
export const USAGE_CONTRACT_V2_VERSION = 2;
export const USAGE_METRICS = Object.freeze([
  "input", "output", "cacheRead", "cacheWrite", "cost",
]);

const provenanceValues = new Set(["reported", "estimated"]);
const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const usable = (value) => typeof value === "number" && Number.isFinite(value) && value >= 0;

/** Calculate a cost metric from usage carriers, or return null when it is unverified. */
export function costFromCarriers(carriers, incomplete, ambiguous) {
  if (!carriers.length || incomplete || ambiguous) return null;
  let value = 0;
  let estimated = false;
  for (const usage of carriers) {
    if (!isRecord(usage) || !isRecord(usage.cost)) return null;
    const cost = usage.cost;
    if (cost.totalFromProvider === true) {
      if (!usable(cost.total)) return null;
      value += cost.total;
      continue;
    }
    if (cost.totalFromProvider !== false || !usable(cost.total) || cost.total <= 0) return null;
    const fields = ["input", "output", "cacheRead", "cacheWrite"];
    if (fields.some((field) => !usable(usage[field]) || !usable(cost[field]) || (usage[field] > 0 ? cost[field] <= 0 : cost[field] !== 0))) return null;
    const componentTotal = fields.reduce((sum, field) => sum + cost[field], 0);
    const tolerance = 8 * Number.EPSILON * Math.max(1, Math.abs(componentTotal), Math.abs(cost.total));
    if (!Number.isFinite(componentTotal) || Math.abs(componentTotal - cost.total) > tolerance) return null;
    value += cost.total;
    estimated = true;
  }
  return Number.isFinite(value) ? { value, provenance: estimated ? "estimated" : "reported" } : null;
}

function normalizeMetric(metric, field) {
  if (metric === undefined || metric === null) return { status: "missing" };
  if (!isRecord(metric) || !Number.isFinite(metric.value) || metric.value < 0 ||
      !provenanceValues.has(metric.provenance)) {
    throw new TypeError(`Invalid ${field} metric`);
  }
  return { status: metric.provenance, value: metric.value };
}

/** Create a sanitized snapshot; unknown input fields are deliberately ignored. */
export function createUsageSnapshot(input) {
  const version = input?.version ?? USAGE_CONTRACT_VERSION;
  if (!isRecord(input) || ![USAGE_CONTRACT_VERSION, USAGE_CONTRACT_V2_VERSION].includes(version) ||
      typeof input.sessionId !== "string" || !input.sessionId.trim() ||
      !Number.isSafeInteger(input.reference) || input.reference < 0 ||
      !["complete", "incomplete"].includes(input.builderCoverage)) {
    throw new TypeError("Invalid snapshot identity, reference, or builder coverage");
  }
  if (input.metrics !== undefined && !isRecord(input.metrics)) throw new TypeError("metrics must be an object");
  const metrics = {};
  for (const field of USAGE_METRICS) metrics[field] = normalizeMetric(input.metrics?.[field], field);
  if (version === USAGE_CONTRACT_VERSION) {
    return { version, sessionId: input.sessionId, reference: input.reference, builderCoverage: input.builderCoverage, metrics };
  }
  if (input.builderCoverage !== "incomplete" || !Array.isArray(input.builders)) {
    throw new TypeError("Invalid v2 builder coverage or builders");
  }
  const ids = new Set();
  const builders = input.builders.map((builder) => {
    if (!isRecord(builder) || typeof builder.id !== "string" || !/^[0-9a-f]{64}$/.test(builder.id) || ids.has(builder.id)) {
      throw new TypeError("Invalid or duplicate builder identity");
    }
    if (builder.metrics !== undefined && !isRecord(builder.metrics)) throw new TypeError("builder metrics must be an object");
    ids.add(builder.id);
    const builderMetrics = {};
    for (const field of USAGE_METRICS) builderMetrics[field] = normalizeMetric(builder.metrics?.[field], field);
    return { id: builder.id, metrics: builderMetrics };
  });
  return { version, sessionId: input.sessionId, reference: input.reference, builderCoverage: "incomplete", metrics, builders };
}

/** Return field-by-field deltas, or an explicit non-calculable result. */
export function differenceUsageSnapshots(earlierInput, laterInput) {
  if (earlierInput?.version === 2 || laterInput?.version === 2) {
    return { version: USAGE_CONTRACT_VERSION, calculable: false, reason: "unsupported-v2-difference" };
  }
  let earlier, later;
  try {
    earlier = validateSnapshot(earlierInput);
    later = validateSnapshot(laterInput);
  } catch (error) {
    return { version: USAGE_CONTRACT_VERSION, calculable: false, reason: "invalid-snapshot" };
  }
  if (earlier.sessionId !== later.sessionId) {
    return { version: USAGE_CONTRACT_VERSION, calculable: false, reason: "different-session" };
  }
  if (earlier.reference >= later.reference) {
    return { version: USAGE_CONTRACT_VERSION, calculable: false, reason: "unordered-references" };
  }

  const metrics = {};
  for (const field of USAGE_METRICS) {
    const before = earlier.metrics[field], after = later.metrics[field];
    if (before.status === "missing" || after.status === "missing") {
      metrics[field] = { status: "missing" };
      continue;
    }
    if (after.value < before.value) {
      return { version: USAGE_CONTRACT_VERSION, calculable: false, reason: `decreasing-${field}` };
    }
    metrics[field] = {
      status: before.status === "estimated" || after.status === "estimated" ? "estimated" : "reported",
      value: after.value - before.value,
    };
  }
  const complete = earlier.builderCoverage === "complete" && later.builderCoverage === "complete";
  return {
    version: USAGE_CONTRACT_VERSION,
    calculable: true,
    sessionId: earlier.sessionId,
    fromReference: earlier.reference,
    toReference: later.reference,
    builderCoverage: complete ? "complete" : "incomplete",
    metrics,
  };
}

function validateSnapshot(snapshot) {
  if (!isRecord(snapshot) || snapshot.version !== USAGE_CONTRACT_VERSION ||
      typeof snapshot.sessionId !== "string" || !snapshot.sessionId.trim() ||
      !Number.isSafeInteger(snapshot.reference) || snapshot.reference < 0 ||
      !["complete", "incomplete"].includes(snapshot.builderCoverage) || !isRecord(snapshot.metrics)) {
    throw new TypeError("Invalid snapshot");
  }
  const metrics = {};
  for (const field of USAGE_METRICS) {
    const metric = snapshot.metrics[field];
    if (!isRecord(metric)) throw new TypeError(`Invalid ${field} metric`);
    if (metric.status === "missing") metrics[field] = { status: "missing" };
    else if ((metric.status === "reported" || metric.status === "estimated") &&
        Number.isFinite(metric.value) && metric.value >= 0) {
      metrics[field] = { status: metric.status, value: metric.value };
    } else throw new TypeError(`Invalid ${field} metric`);
  }
  return {
    version: USAGE_CONTRACT_VERSION,
    sessionId: snapshot.sessionId,
    reference: snapshot.reference,
    builderCoverage: snapshot.builderCoverage,
    metrics,
  };
}
