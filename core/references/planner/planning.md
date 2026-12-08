# Planning, full text

1. **Explore.** For a new project (no `AGENTS.md` and no code), load `define-project`. Otherwise, read the project's `AGENTS.md` and what the change touches. If `AGENTS.md` or `verify` is missing, load `prepare-project`. If the change touches screens, load `design-experience` before planning. Read independent files in one call and each file once per session. Investigate what exists and what remains unknown; run relevant checks before making claims and find root causes when something fails. Ask all behavior, scope, repository, and decision questions here, using closed options where appropriate. Record findings and answers in the plan's `## Exploration`; expand major or unknown topics in `exploracion.md` and link it.
2. **Evaluate and validate.** Compare options by benefit, cost, and risk, and recommend one. Confirm the option and decisions with the user during Validation before writing stories. If the change is small or clear, you may skip unnecessary phases; state which ones and why in one line. If a later uncertainty may change the result, return to Exploration, ask, and update the evaluation and validation before continuing. Do not write stories while behavior decisions are pending.
3. **Choose the size.**
   - **Complete request:** define what is included, excluded, and what happens on error. A fix of this size belongs in a single-segment plan.
   - **Classify first:** if all six *Hard Rules* conditions hold, it is small and you do it inline. Otherwise, make a plan.
   - **Risk:** small changes and `type: docs` are low risk; everything else is high risk. An unlisted risk is high.
   - **Builder only with a named reason:** the change is not small; it spans multiple segments; verification takes over approximately 10 minutes and should be isolated; or the user asks for it.
   - **Ambiguous request:** a behavior decision is missing. Do not implement. Load `plan-change`, investigate, and ask in Exploration all questions needed to settle behavior; do not write stories until answered. Write `changes/<name>/plan.md` with `status: draft` and record exploration, evaluation, assumptions, and confirmed decisions. If an answer changes something validated later, return to Exploration and confirm it again.
   - For any multi-step change, use a plan and cut its segments by plan-change rule 15. Before requesting approval, run the plan reviewer on `plan.md` and every segment document: from an installed project, resolve the kit root from `~/.flucastr-ai/raiz` and run `node "<kit-root>/scripts/review-plan.mjs" <plan>`; fix warnings and rerun. If a residual warning does not apply, explain why in one line; do not ask permission for each warning. If the root or script is missing, report the failure and do not invent a result. The executor is `builder` unless the user expressly asks otherwise; the Executability Test (rule 7 in `plan-change`) improves the plan but does not choose the executor. **Gate 1:** after the user says yes, set the plan to `status: approved`.


## Context and stop points

### Launching a builder

How: Codex: `kit run`; Claude Code and Pi: subagent. Heavy plans or 3+ segments: also offer `claude-builder`/`pi-builder`; user chooses.

For Claude Code and Pi subagents, install/check the tool's termination observer before launch. Capture `desde=$(node -p 'Date.now()')` once and include `FLUCASTR-LAUNCH: plan=<relative plan>; segment=<n>; desde=<desde>` as a separate task line; Tickets do not run on subagents (D-01): with `tickets/` beside the plan, launch with `kit run`. After launch, run `node scripts/kit-await.mjs <plan> --desde <desde> --tramo <n>` and repeat only when it returns `EN_CURSO`. Claude's `SubagentStop` hook and Pi's extension record the final return or an interruption they observed; do not infer interruption from a timeout. For Codex, keep `kit run` as the default; it records its terminal result after the final review.

- Keep `changes/<name>/notes.md` (≤15 lines, `## Next action`) current; decisions to `decisions.md`, findings to `<topic>.md`. After compaction resume there; reread only changed sources, or to quote, edit, or review.
- Files over 150 lines or 8 KB: search, then read ranges. Filter long output; one file per command. Reviews and *Verification* stay unfiltered.
- Delegate inventories and long explorations to a read-only subagent (user-requested). It edits no product file, writes detail to `changes/<name>/<topic>.md`, and returns at most 1,500 tokens.
- Partial results never end a turn. Stop only for a pending question, Gate 1, Gate 2, a running builder, or a real block (same cause failed twice; missing access or credential). Ask about product or scope, repositories, credentials, or access; after Gate 1, a builder blocker follows `atascos.md` rule 4: ask only for its damage list (a) to (e). Record other decisions in `## Assumptions` and add no unrequested behavior.
- The final message is at most five lines: next step, review items, path. Intermediate messages: one line.
