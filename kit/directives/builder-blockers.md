# Blocked or interrupted builders

Consult this guide only when a builder reports a blocker or execution is interrupted, including when no report exists. Do not read it during routine planning or startup.

## Evidence and status

- Do not validate or mark the task done while blocked or interrupted.
- Separate evidence into completed/passed, failed, and pending/not-run. Assess available evidence only within the planner's permissions and the handoff's Areas. A failed scenario stays failed; do not reword it.
- If no report exists, say explicitly that it is missing. Inspect only state/evidence within permissions; infer neither results nor that no changes occurred. Do not assume worktree state from silence.
- Never automatically rerun failed work. Do not mark pending work as passed or validated.

## Next step and boundaries

Propose the minimum next step: clarify an ambiguity, split/re-scope work, or consult the person as appropriate. Ask before any decision outside confirmed scope or approval. Respect safety, Areas, repository boundaries, base/branch rules, and all required approvals. Never read secrets, commit/push, open/merge a PR, deploy, or broaden scope. No automatic retries and no universal timeout rule.

Textual reports/tests are evidence only for what they check; do not claim real-session behavior without observing it.

## Handoff files and retries

- While the task stays open, keep its handoff and report in `docs/handoffs/` as evidence and a resume point. A retry gets a new ID (`B12.1b`); never overwrite the evidence.
- When the task moves to `Done` or `Won't`, delete both files after recording what is durable in the task sheet or backlog. Never delete evidence automatically: tell the person which files go. If they were committed, git history keeps them.
- When two handoffs of one task end without validation (blocked, interrupted or returned), do not write a third as it is. Propose to reduce, split or cancel, and record the person's decision in the task sheet or backlog.
