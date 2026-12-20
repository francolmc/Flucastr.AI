# Health review and migration

Only on explicit request; never startup/automatic audit. Begin with planner's bounded Git discovery: root and immediate children only, no symlinks or recursion. Treat detections as candidates; ask which are project repositories and roles. Compare membership with documentation, report differences, and do not change it. Then inspect relevant sources within confirmed repositories as needed. Do not read unconfirmed repositories.

## Review

Inspect relevant instructions (including root and repository-specific `AGENTS.md`), the root backlog and its linked partial plans, and useful technical/project documentation. Follow references only as needed to understand current rules and affected documents. Exclude secrets and credentials (including `.env`), personal data, dependencies, generated/temporary data. Consult historical material only when relevant evidence is missing or ambiguous; label it historical, not current instruction.

Report findings by repository and source, distinguishing verified evidence, inference, uncertainty, and gaps. Classify conflicts, duplicates, useful rules, recorded decisions, open/pending work, and obsolete or superseded material separately. A partial plan remains partial unless its completion is evidenced; preserve unresolved work and references. Do not treat `AGENTS.md` as obsolete by default: it may hold product or security constraints. State scope and what was not inspected.

For relevant history, propose a bounded follow-up in the root backlog; record only after scope and priority are agreed. Explore pertinent sources, separate history from current instructions, identify decisions and unresolved work, and propose document/task destinations. Ask the person about ambiguities; never infer. Treat `memory.md` and `memoria.md` as possible duplicates or conflicts, not precedence; ask before consolidating or moving contents. Kit memory is optional; do not create it empty.

## Migration proposal

Check whether root `AGENTS.md` and `BACKLOG.md` exist. If either is missing, propose preparing both; offer to create a missing backlog from the template and wait for acceptance. Preserve existing rules before editing instructions. For existing material, explain conflicts and map every useful rule, decision, and pending item to exact destinations and affected references; keep repository rules local and project control at root. Distinguish current from historical. Suggest `docs/archive/` only for relevant history, never in bulk. Do not silently reconcile conflicts, assert unverified facts, or create/replace existing documents.

Before editing instructions or moving, archiving, backing up, or deleting, ask confirmation of concrete changes with rationale, exact source/destination, and reference effects. No wholesale deletion/archiving or default backups. Until confirmed, provide findings and proposal only.

## Continue after approval

After approval of concrete migration changes and continuation tasks, apply approved changes within planner permissions; do not ask again for already authorized edits. Distinguish current from historical material and record agreed continuation tasks in the root backlog. Never silently create or replace existing documents. Report what was applied and remains pending. Approval does not cover unspecified changes.

For a single repository, follow its root-relative locations and rules. In a confirmed workspace, honor each repository's location and rules and use one root backlog, not separate repository backlogs. Changes outside the planner's permissions follow the builder handoff workflow. Do not silently alter repository membership, permissions, or approvals required for other changes.

## Budget

Keep always-loaded files within `directives/budget.md` caps; do not raise them. Prefer this on-demand procedure. Measure the agent file and each always-loaded directive with `wc -c`; report values against caps. Load this directive only for health review or migration.
