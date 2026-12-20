# Task-scoped YOLO operations

Read this guide before activating or using YOLO, together with `task-yolo.md`. The main directive controls task discussion/applicability; all applicable rules in both directives are required. Neither grants permission beyond normal approvals and safety.

## Verify and recover

Before use, parse the record strictly and verify its top-level task still exists and is open in the root backlog. Before applying it to a subtask, verify that subtask exists, is open, and is a direct child. Missing, malformed, ambiguous, unreadable, closed, abandoned, or otherwise stale records grant no YOLO permissions: act normally and ask the person to resolve authorization when needed. Never infer, repair, or reactivate a record. Re-check authorization and status before use, including after restart or task switch. For the recorded task and its existing direct subtasks, remind the person that YOLO is active and can be disabled.

Within authorized scope, proceed with bounded routine exploration and routine in-scope decisions without repeated permission. This waives only routine exploratory confirmations; it does not waive any approval or override planner authority, workspace/repository boundaries, delegated Areas, validation, handoff, builder, or branch rules. The planner maintains the record only for explicit activation, progress, exhaustion, disablement, or task closure/abandonment.

## Budget and stopping

The agreed budget counts bounded exploration actions (one bounded read, search, command, or test run is one action; compound/unbounded exploration is not one action). Before each action, ensure `used < budget`, increment used, and persist the record before acting. Count across sessions; do not reset or increase budget without renewed explicit agreement. At `used == budget`, pause exploration, ask the person how to proceed, keep the record active, and report the pause. Do not disguise a batch as one action. Routine execution of already-understood in-scope work is not exploration, but stop if resolving uncertainty needs further exploration.

## Disablement and safety

When the person disables YOLO, or the task is closed or abandoned, write the same record with `state: inactive`, preserving task and counters, and report the change to the person. Never infer disablement or silently reactivate. If the record cannot safely be updated, stop YOLO and explain; normal permissions apply. Never use YOLO for secrets, commit, push, PR, merge, deploy, or any action requiring normal approval. Ask before major scope changes or irreversible decisions. Task validation and builder/branch rules remain mandatory. YOLO is behavioral guidance, not a security enforcement mechanism.
