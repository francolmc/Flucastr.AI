# Task-scoped YOLO

YOLO is optional behavioral guidance for one explicitly authorized backlog task. It is not a security control and never overrides safety rules, approvals, repository boundaries, validation, or builder/branch rules.

## Record and activation

The only record is project-root `docs/task-yolo.md`, with exactly five lines in this order:

```text
format: task-yolo-v1
state: active
task: B46
budget: 12
used: 0
```

Task IDs use the backlog ID form, and budget/used are non-negative decimal integers with `used <= budget`. No extra lines, duplicate keys, whitespace variants, or unknown values are valid. `state` is `active` or `inactive`. Inactive records retain the task and counters. This small record contains no other authorization.

Do not activate automatically. Activation requires the person's explicit request for exactly one existing open top-level task and agreement on a positive integer exploration budget. Confirm the selected task and budget in the response, then write an active record with used zero. Read only the root backlog to verify task existence/status; preserve its two-level limit. The planner alone may create or update this record. On startup, minimally check only whether `docs/task-yolo.md` exists; read it only when task work is discussed. As soon as any task work is discussed, read the record and this directive before deciding applicability: parse the record first to identify the authorized task, then verify the task and any discussed direct subtask in the root backlog. This sequencing applies across sessions and task switches; do not decide a task is unrelated before identifying the recorded task. Do not discover arbitrary project files.

## Recovery and boundaries

Before using YOLO, parse the record strictly and verify its top-level task still exists and is open in the root backlog. Before applying it to a subtask, verify that subtask also exists, is open, and is a direct child of that task. Missing, malformed, ambiguous, unreadable, closed, abandoned, or otherwise stale records grant no YOLO permissions: act normally and ask the person to resolve authorization when needed; never infer, repair, or reactivate it. When the person discusses another task, give it normal permissions. For the recorded task and its existing direct subtasks (backlog has only two levels), remind the person that YOLO is active and can be disabled. Re-check authorization and task status before use, including after a restart or task switch.

Within the authorized task and its existing direct subtasks, proceed with bounded routine exploration and routine in-scope decisions without repeated permission. This waives only routine exploratory confirmations. It does not waive approvals for scope or priority changes, safety, irreversible decisions, or any other mandatory approval, nor does it override planner edit authority, workspace/repository boundaries, existing delegated Areas, validation, handoff requirements, builder rules, or branch rules. Do not create subtasks recursively, add scope, or apply permissions to another task. The planner maintains the record only for explicit activation, progress, exhaustion, disablement, or task closure/abandonment.

## Budget and stopping

The agreed budget counts bounded exploration actions (one bounded read, search, command, or test run is one action; a compound/unbounded exploration is not one action). Before each such action, ensure `used < budget`; then increment `used` and persist the record before acting. Count across sessions and do not reset or increase the budget without renewed explicit agreement. At `used == budget`, pause exploration and ask the person how to proceed; keep the record active and report the pause. Do not disguise a batch of actions as one. Routine execution of already-understood in-scope work is not exploration, but stop if resolving uncertainty requires further exploration.

## Disablement and safety

When the person disables YOLO, or the task is closed or abandoned, write the same record with `state: inactive`, preserve task and counters, and report the change. Never infer disablement or silently reactivate an inactive record. If the record cannot safely be updated, stop YOLO and explain; normal permissions apply. Never use YOLO for secrets, commit, push, PR, merge, deploy, or any action requiring normal approval. Ask before major scope changes or irreversible decisions. Task validation and builder/branch rules remain mandatory. YOLO is behavioral guidance, not a security enforcement mechanism.
