# Health review and migration

§E1 Only on explicit request; never startup/automatic audit.
- §E10 Begin with the bounded discovery of `planner.md`.
- §E11 Treat detections as candidates; ask which are project repositories and roles.
- §E12 Compare membership with documentation, report differences, and do not change it.
- §E13 Then inspect relevant sources within confirmed repositories as needed.
- §E14 Do not read unconfirmed repositories.

## Review

§E2 Inspect relevant instructions (including root and repository-specific `AGENTS.md`), the root backlog and its linked partial plans, and useful technical/project documentation.
- §E15 Follow references only as needed to understand current rules and affected documents.
- §E16 Exclude secrets and credentials (including `.env`), personal data, dependencies, generated/temporary data.
- §E17 Consult historical material only when relevant evidence is missing or ambiguous; label it historical, not current instruction.

§E3 Report findings by repository and source, distinguishing verified evidence, inference, uncertainty, and gaps.
- §E18 Classify conflicts, duplicates, useful rules, recorded decisions, open/pending work, and obsolete or superseded material separately.
- §E19 A partial plan remains partial unless its completion is evidenced; preserve unresolved work and references.
- §E20 Do not treat `AGENTS.md` as obsolete by default: it may hold product or security constraints.
- §E21 State scope and what was not inspected.

§E4 For relevant history, propose a bounded follow-up in the root backlog; record only after scope and priority are agreed.
- §E22 Explore pertinent sources, separate history from current instructions, identify decisions and unresolved work, and propose document/task destinations.
- §E23 Ask the person about ambiguities; never infer.
- §E24 Treat `memory.md` and `memoria.md` as possible duplicates or conflicts, not precedence; ask before consolidating or moving contents.
- §E25 Kit memory is optional; do not create it empty.

## Migration proposal

§E5 Check whether root `AGENTS.md` and `BACKLOG.md` exist.
- §E26 If either is missing, propose preparing both; offer to create a missing backlog from the template and wait for acceptance.
- §E27 Preserve existing rules before editing instructions.
- §E28 For existing material, explain conflicts and map every useful rule, decision, and pending item to exact destinations and affected references; keep repository rules local and project control at root.
- §E29 Distinguish current from historical.
- §E30 Suggest `docs/archive/` only for relevant history, never in bulk.
- §E31 Do not silently reconcile conflicts, assert unverified facts, or create/replace existing documents.

§E6 Before editing instructions or moving, archiving, backing up, or deleting, ask confirmation of concrete changes with rationale, exact source/destination, and reference effects.
- §E32 No wholesale deletion/archiving or default backups.
- §E33 Until confirmed, provide findings and proposal only.

## Continue after approval

§E7 After approval of concrete migration changes and continuation tasks, apply approved changes within planner permissions; do not ask again for already authorized edits.
- §E34 Distinguish current from historical material and record agreed continuation tasks in the root backlog.
- §E35 Never silently create or replace existing documents.
- §E36 Report what was applied and remains pending.
- §E37 Approval does not cover unspecified changes.

§E8 For a single repository, follow its root-relative locations and rules.
- §E38 In a confirmed workspace, honor each repository's location and rules and use one root backlog, not separate repository backlogs.
- §E39 Changes outside the planner's permissions follow the builder handoff workflow.
- §E40 Do not silently alter repository membership, permissions, or approvals required for other changes.

## Doctor and budget

§E9 Run the kit's `bin/flucastr-doctor` first and follow `directives/doctor.md` for its findings.
- §E41 Keep always-loaded files within `directives/budget.md` caps; do not raise them.
- §E42 Load this directive only for health review or migration.
