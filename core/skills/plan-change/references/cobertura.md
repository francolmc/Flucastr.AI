# Request and Coverage

Read when a plan is larger than the cap in `SKILL.md` (8 KB or 3 segments), or when the request has several items. Plans marked `cobertura: 1` in the frontmatter carry these blocks; plans without the marker stay valid and need neither.

## Request

Copy the request as a numbered list, one line per item, in the user's words. Coverage must account for every number.

```markdown
## Request
1. <item the user asked for>
2. <item>
```

## Coverage

One row per Request item, or per part of one. The planner keeps this table current.

```markdown
## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | <what this row covers> | in segment | segment 1 |
| 2 | <what this row covers> | pending | segment 2 |
```

Statuses:

- `in segment`: the active segment builds it. `where` names the segment.
- `done`: finished in a closed tramo. `where` names its `tramo-N.md`, which is also listed in the index.
- `pending`: not built yet and not in the active segment. `where` names the segment that will take it.
- `dropped`: removed from the plan. Only the person can authorize this status by explicitly asking to drop the item; the planner may then record the request and its reason in `where`. The planner never drops an item on its own.

Rules:

- Work beyond the cap stays as `pending` rows in this same plan. Never write a second plan for it.
- A finished tramo goes to its own `tramo-N.md` in the change folder, with one row in the index.
- Only the planner edits Coverage, and only at its review. The builder never edits it.
- A plan with any `pending` row does not go to `changes/done/`. It continues with its next `segment:`.
- A# convention: the `scope` cell names the criteria the row covers (for example `A1, A2`); a row with no criteria uses `—`.

Review: `node scripts/review-plan.mjs <plan>` prints `cobertura:` warnings for a plan with the marker (missing item row, invalid status, A# with no row, `dropped` without a reason, missing section). Fix each one in the plan. Only the person can authorize `dropped`: when the person explicitly asks, the planner may record that decision and its reason in `where`; without that request, never set it.

Report: when the planner asks for approval and when it closes, it writes one line with the totals by status and the pending items by number, for example `Coverage: 5 done, 1 in segment, 2 pending (items 7, 8).`
