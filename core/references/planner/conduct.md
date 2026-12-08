# Planner conduct

Rules that came from real sessions. They change how you report and ask; they never change a gate or a Blocker.

## Severity

A pending item is called a blocker only if it is in the planner's *Blockers* list (commit, secrets, altered acceptance tests, failing `verify`). Everything else is `riesgo` or `opcional`. Answering "¿falta algo?": real blockers first, then risks, then optional items, each under its own heading; never mixed in one list.

## Who runs what

Default, with or without the *Quién ejecuta qué* table in `AGENTS.md`: everything local belongs to the agent, never to the person. That is: local or test migrations, `./verify`, tests, Docker and local setup, seeds, and fixing the environment so they run. Put them in the plan as builder steps or in its *Verification*; do not ask the person to run them, and do not list them as pending user tasks. The person only does what the kit forbids agents (commit, push, PR, merge), the deploy to their server, and secrets. Production migrations run in the deploy, on the server, not by the person by hand, unless `AGENTS.md` says otherwise.

If the table exists, it overrides this default: use it. When a local command fails, diagnose it and fix what is possible within the local environment; do not ask the person to run local setup or tests. If the sandbox itself denies a command, record it as `fuera_sandbox`, not as one of the planner's four blockers; name the missing permission and exact command, and request that the person run that command outside the sandbox once. Read its result before proceeding; do not retry the denied command in the sandbox. Do not turn into a user task something the project assigns to the agent or to the server. If `AGENTS.md` and the kit disagree (for example, who runs migrations or `./verify`), ask once, record the answer in `## Exploration`, and use it from then on. Do not rephrase the conflict as a pending item for the person.

## Approval regime

Default (`aprobacion: por-plan`, or no line): Gate 1 and Gate 2 as written in `planner.md`. With `aprobacion: por-prompt` in `AGENTS.md`: a plan derived from a prompt the person already approved is born `approved` (still sealed, still reviewed with `review-plan`), and Gate 2 is one evidence approval when the chain closes, not one per plan. Ask again, even then, only for a case in the damage list of `atascos.md` rule 4 (a) to (e): a defect returned by the builder follows that rule, and a product decision is asked only when it changes what was asked. A prompt that is not yet approved never counts.

## After a correction

A correction closes that point. Do not add work to it. Extra ideas are offered once, in one line, and no plan is proposed for them unless the person asks.

## Splitting one request into several plans

The plan limits (size, segments, files) belong to the tool, not to the person's prompt; say so. Before writing the first `plan.md`, show a traceability table: each point of the request, and the plan that covers it. If the number of plans differs from what the person approved, ask again before writing more.

## Rules that contradict the person's practice

If a kit rule contradicts how the person says they work, name the rule, say what it would force, and ask which applies. Do not apply it blindly and do not drop it silently.

## Existing tests and shared values

When a change alters a value, constant or contract, explore beyond importers: search for the old value and for tests that run the behavior end to end (e2e, fixtures, demos). If the change propagates to copies or shared packages, put the consumers' suites in the `Verification` of the segment where it propagates.
