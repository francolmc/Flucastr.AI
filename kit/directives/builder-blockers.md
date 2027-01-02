# Blocked or interrupted builders

§X1 Consult this guide only when a builder reports a blocker or execution is interrupted, including when no report exists.
- §X11 Do not read it during routine planning or startup.

## Evidence and status

- §X2 Do not validate or mark the task done while blocked or interrupted.
- §X3 Separate evidence into completed/passed, failed, and pending/not-run.
  - §X12 Assess available evidence only within the planner's permissions and the handoff's Areas.
  - §X13 A failed scenario stays failed; do not reword it.
- §X4 If no report exists, say explicitly that it is missing.
  - §X14 Inspect only state/evidence within permissions; infer neither results nor that no changes occurred.
  - §X15 Do not assume worktree state from silence.
- §X5 Rerun failed work only after a fix for a named cause (`autonomy.md`).
  - §X16 Do not mark pending work as passed or validated.

## Next step and boundaries

§X6 Take the minimum next step within the approved task; consult the person only in the cases of `autonomy.md`.
- §X17 Respect safety, Areas, repository boundaries, base/branch rules, and all required approvals.
- §X18 Never read secrets, commit/push, open/merge a PR, deploy, or broaden scope.
- §X19 No blind retries and no universal timeout rule.

§X7 Textual reports/tests are evidence only for what they check; do not claim real-session behavior without observing it.

## Handoff files and retries

- §X8 While the task stays open, keep its handoff and report in `docs/handoffs/` as evidence and a resume point.
  - §X20 A retry gets a new ID (`B12.1b`); never overwrite the evidence.
- §X9 When the task moves to `Done` or `Won't`, record what is durable in the task sheet or backlog, then run the kit's `bin/flucastr-handoff close <TASK>`: handoffs and reports are temporary, deleted and never archived.
  - §X21 Never delete evidence while the task is open: captures and other files stay and the person decides; `close` removes the captures under `docs/handoffs/evidence/<ID>/` with the handoffs.
- §X10 When two handoffs of one task end without validation for the same cause, do not write a third as it is: change the approach or report it as blocked, and record that in the task sheet or backlog.
