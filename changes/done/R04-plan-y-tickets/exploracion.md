# Exploration — R04-plan-y-tickets

## Findings (checked in the repo)
- `scripts/review-plan.mjs:77-80` already warns above 8192 bytes; a non-empty `Excepción de tamaño:` cancels it with no ceiling (line 77). P15 plan (41939 B) has one at line 16, so it passes the size check today; P16 (32379 B) has it on line 41 mixed into another line, so it warns. A1 therefore needs the 12288 ceiling (D-03).
- `analyze()` returns early when there is no `## Steps` (line 90). A `format: 3` plan has none, so it needs its own branch.
- `tests/review-plan/review-plan.test.mjs:366-375` asserts that the exception cancels the warning at 8193 bytes; it must move above 12288 for the failing side.
- Product files for the 3-file limit: only `scripts/review-plan.mjs` (`.md` and tests are not product files).
- Sizes before (bytes / cap): `core/agents/planner.md` 8106/8192; `core/skills/plan-change/SKILL.md` 6127/6144; `references/template.md` 2102/3072; `AGENTS.md` 6125/6144; `builder.md`+`execute-plan/SKILL.md` 12075/13500; `templates/plan.md` 2102 (symlinked from the skill).
- `SKILL.md` has 17 bytes free: any mention of tickets must be paid for by compressing text in the same file.

## Evaluation
- Opt-in `format: 3` (chosen) vs replacing the default: replacing costs a broken builder flow now; opt-in costs one more format until the builder adopts tickets.

## Assumptions
- P15 and P16 plans stay in `changes/done/`; the test reads them in place.
