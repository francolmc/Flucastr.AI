# Blocked or interrupted builders

Consult this guide only when a builder reports a blocker or execution is interrupted, including when no report exists. Do not read it during routine planning or startup.

## Evidence and status

- Do not validate or mark the task done while blocked or interrupted.
- Separate evidence into completed/passed, failed, and pending/not-run. Assess available evidence only within the planner's permissions and the handoff's Areas. A failed scenario stays failed; do not reword it.
- If no report exists, say explicitly that it is missing. Inspect only state/evidence within permissions; infer neither results nor that no changes occurred. Do not assume worktree state from silence.
- Rerun failed work only after a fix for its cause (`autonomy.md`), at most twice per cause. Do not mark pending work as passed or validated.

## Next step and boundaries

Take the minimum next step within the approved task; consult the person only in the cases of `autonomy.md`. Respect safety, Areas, repository boundaries, base/branch rules, and all required approvals. Never read secrets, commit/push, open/merge a PR, deploy, or broaden scope. No blind retries and no universal timeout rule.

Textual reports/tests are evidence only for what they check; do not claim real-session behavior without observing it.

## Handoff files and retries

- While the task stays open, keep its handoff and report in `docs/handoffs/` as evidence and a resume point. A retry gets a new ID (`B12.1b`); never overwrite the evidence.
- When the task moves to `Done` or `Won't`, record what is durable in the task sheet or backlog, then run the kit's `bin/flucastr-handoff close <TASK>`: handoffs and reports are temporary, deleted and never archived. Never delete evidence automatically: captures and other files stay and the person decides.
- When two handoffs of one task end without validation for the same cause, do not write a third as it is: change the approach or report it as blocked, and record that in the task sheet or backlog.
