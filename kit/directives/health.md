# Health review and migration

Use only on explicit request; this is not startup work or an automatic audit. Begin with the planner's bounded Git discovery: root and immediate children only, no symlinks or recursion. Treat detections as candidates; ask which are project repositories and their roles. During health review, compare with documented membership, report differences, and do not change membership. After confirmation, inspect relevant sources within confirmed repositories as needed; this on-demand document review is distinct from bounded Git discovery. Do not read unconfirmed repositories.

## Review

Inspect relevant instructions (including root and repository-specific `AGENTS.md`), the root backlog and its linked partial plans, and useful technical/project documentation. Follow references only as needed to understand current rules and affected documents. Exclude secrets and credentials (including `.env`), personal data, dependencies, generated/temporary data. Consult historical material only when relevant evidence is missing or ambiguous; label it historical, not current instruction.

Report findings by repository and source, distinguishing verified evidence, inference, uncertainty, and gaps. Classify conflicts, duplicates, useful rules, recorded decisions, open/pending work, and obsolete or superseded material separately. A partial plan remains partial unless its completion is evidenced; preserve unresolved work and references. Do not treat `AGENTS.md` as obsolete by default: it may hold product or security constraints. State scope and what was not inspected.

## Migration proposal

For any instructions that load automatically or conflict with the kit, first explain the conflict and propose an information-preserving destination for every useful rule, decision, and pending item, plus specific instruction adaptations. Account for each repository's distinct rules and every affected reference; keep project-specific rules in the appropriate repository and project control in the root. Do not silently reconcile conflicts or assert unverified facts.

Ask the person to confirm the concrete changes before editing instructions or moving, archiving, backing up, or deleting anything. Include rationale, exact source and destination, and reference effects. Do not prescribe wholesale deletion or archiving, and do not create backups by default. Until confirmed, provide findings and proposal only.

## Budget

Keep always-loaded files within `directives/budget.md` caps; do not raise caps. Prefer this on-demand procedure to expanding always-loaded instructions. Measure the agent file and each directive that is always loaded with `wc -c`, and report values against the caps. Do not load this directive automatically outside health review or migration.
