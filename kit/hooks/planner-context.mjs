// B173.4: the Pi planner saves its state and compacts at its context limit, or after closing a task.
// Pure logic, applied by the Pi extension (extensions/turn-handover.ts); B173.5 reuses the limit and the texts for Claude Code.
// The limit is the lower of FLUCASTR_CONTEXT_WARN (turn-handover.mjs; 0 turns compaction off) and 60% of the context window.
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { contextLimit } from './turn-handover.mjs';

export const PLANNER_CONTEXT_SHARE = 0.6;
// A `flucastr-handoff close` compacts without the save request once the session holds this many tokens.
export const CLOSE_COMPACT_TOKENS = 40000;

export const SAVE_MESSAGE = 'Flucastr: this session is near its context limit and will be compacted when this run ends. Before it is, save the decisions, the state and the pending items in the task sheet and the backlog, so the next session can pick them up. Then end with your handover line (✅, ❓ or ⏳).';
export const COMPACT_INSTRUCTIONS = 'Keep the person\'s requests and approvals in their own words, the decisions made, the task and handoff IDs, the state of the task in progress and the pending items. The backlog and the task sheet hold the details.';

export function compactingNotice() {
  return 'Flucastr: compacting this session; the decisions, the state and the pending items are kept.';
}

export function compactFailedNotice(reason) {
  return `Flucastr: compaction failed (${reason}); the session keeps its full context.`;
}

// The token count at which compaction is asked, or undefined when it is off (FLUCASTR_CONTEXT_WARN is 0).
// Without a context window only the token limit applies.
export function compactLimit(contextWindow) {
  const warn = contextLimit();
  if (warn === 0) return undefined;
  if (typeof contextWindow !== 'number' || !Number.isFinite(contextWindow) || contextWindow <= 0) return warn;
  return Math.min(warn, contextWindow * PLANNER_CONTEXT_SHARE);
}

const isCount = (value) => typeof value === 'number' && Number.isFinite(value);

// True at or over the limit, false under it (which re-arms compaction), undefined without a count or a limit.
function measure(state, tokens, contextWindow) {
  const limit = compactLimit(contextWindow);
  if (limit === undefined || !isCount(tokens)) return undefined;
  if (tokens < limit) {
    state.compacted = false;
    return false;
  }
  return true;
}

export function createCompaction() {
  return { saveAsked: false, closed: false, compacted: false };
}

// Records a tool result: a successful `flucastr-handoff close <TASK>` (bash) marks the session as closed.
export function noteToolResult(state, event) {
  if (event?.toolName !== 'bash' || event.isError === true) return;
  const command = event.input?.command;
  if (typeof command === 'string' && /\bflucastr-handoff\s+close\s+\S/.test(command)) state.closed = true;
}

// Called at agent_before_settle. Returns 'save' once per compaction when a completed, idle run is over the limit;
// the caller continues the run with SAVE_MESSAGE.
export function beforeSettleAction(state, facts) {
  if (measure(state, facts.tokens, facts.contextWindow) !== true) return undefined;
  if (state.saveAsked || state.compacted || !facts.hasUI || facts.outcome !== 'completed' || facts.running) return undefined;
  state.saveAsked = true;
  return 'save';
}

// Called at agent_settled. Returns 'compact' when a save was asked or a task was closed at 40000 tokens or more,
// and the session is not compacted already; the caller compacts once. Each settle consumes the pending request.
export function settledAction(state, facts) {
  measure(state, facts.tokens, facts.contextWindow);
  const saving = state.saveAsked;
  const closing = state.closed && isCount(facts.tokens) && facts.tokens >= CLOSE_COMPACT_TOKENS;
  state.saveAsked = false;
  state.closed = false;
  if (!saving && !closing) return undefined;
  if (compactLimit(facts.contextWindow) === undefined) return undefined;
  if (!facts.hasUI || facts.outcome === 'aborted' || facts.running || state.compacted) return undefined;
  state.compacted = true;
  return 'compact';
}

// B173.5: the Claude planner's PreCompact hook (its settings run this file). It prints the instructions that keep the
// summary's content, and exits 0; it reads nothing and never blocks the compaction.
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.stdout.write(COMPACT_INSTRUCTIONS);
}
