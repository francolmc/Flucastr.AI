# Task-scoped YOLO

YOLO is optional behavioral guidance for one explicitly authorized backlog task. It is not a security control and never overrides safety rules, approvals, repository boundaries, validation, or builder/branch rules.

## Record and applicability

The only record is project-root `docs/task-yolo.md`, with exactly five lines in this order:

```text
format: task-yolo-v1
state: active
task: B46
budget: 12
used: 0
```

Task IDs use the backlog ID form; budget and used are non-negative decimal integers with `used <= budget`. No extra lines, duplicate keys, whitespace variants, or unknown values are valid. State is `active` or `inactive`; inactive records retain task and counters. The record grants no other authorization.

Do not activate automatically. Activation requires the person's explicit request for exactly one existing open top-level task and agreement on a positive integer exploration budget. Confirm task and budget in the response, then write an active record with used zero. Read only the root backlog to verify task existence/status; preserve its two-level limit. Only the planner may create or update the record. On startup, minimally check whether `docs/task-yolo.md` exists; read it only when task work is discussed.

As soon as any task work is discussed, read the record and this directive before deciding applicability: parse the record first to identify its authorized task, then verify that task and any discussed direct subtask in the root backlog. This applies across sessions and task switches; do not decide a task is unrelated before identifying the recorded task. Do not discover arbitrary project files. For activation or any use of YOLO, read `directives/task-yolo-operations.md` first and follow all its pertinent rules. This complementary guide is not required at routine startup or merely to decide applicability.

## Authorization boundary

The record authorizes only its existing open top-level task and existing open direct subtasks. A subtask must be a direct child (backlog has only two levels). A different task receives normal permissions. No recursive subtasks, added scope, or transfer of authorization. YOLO waives only routine exploratory confirmations; it never waives scope/priority approvals, safety, irreversible or other mandatory approvals, planner edit authority, repository/workspace boundaries, delegated Areas, validation, handoffs, builder rules, or branch rules.
