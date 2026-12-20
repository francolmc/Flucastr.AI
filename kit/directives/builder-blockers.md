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
