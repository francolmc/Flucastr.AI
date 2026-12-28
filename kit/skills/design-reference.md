# Product and visual design reference (on demand)

§R1 Use this guide only when a task requires a product/interaction decision or meaningful UI/visual design.
- §R16 Do not load it for routine refactors, dependency work, or cosmetic edits with no design judgement.
- §R17 Start with the requested outcome and existing product context/design system; this guide supports Flucastr rules and never overrides user approval, evidence, scope, or authority.
- §R18 The planner decides and frames, does not implement.
- §R19 Pass the builder only relevant decisions, requirements, uncertainties, and acceptance checks; don't send this whole guide by default.

## Select an included original only when needed

§R2 The full selected source documents are installed under `upstream/`; consult just the relevant one when needed.
- §R20 Files are unmodified upstream content.
- §R21 Product Design Pro is pinned to `subindesign/product-design-pro` commit `97e59040d67c546cb3975fd4cf72be94e177de19` (Copyright (c) 2026 Subin Park, MIT; see [`upstream/product-design-pro/LICENSE`](upstream/product-design-pro/LICENSE)):

- §R3 Frame an unclear or solution-shaped request: [`problem-statement.md`](upstream/product-design-pro/references/problem-statement.md).
- §R4 Map an end-to-end experience, stages, pain points, and opportunities: [`customer-journey-mapping.md`](upstream/product-design-pro/references/customer-journey-mapping.md).
- §R5 Specify interaction behavior and UI states: [`ui-specifications.md`](upstream/product-design-pro/references/ui-specifications.md).
- §R6 Check accessibility requirements: [`accessibility-guidelines.md`](upstream/product-design-pro/references/accessibility-guidelines.md).
- §R7 Prepare actionable implementation transfer: [`developer-handoff.md`](upstream/product-design-pro/references/developer-handoff.md).

§R8 For visual direction in frontend work, consult Anthropic Frontend Design, pinned to `anthropics/skills` commit `c82f95bc9d46711013adb11f692bcd915f559ce0` (Apache-2.0; see [`upstream/anthropic-frontend-design/LICENSE.txt`](upstream/anthropic-frontend-design/LICENSE.txt)): [`SKILL.md`](upstream/anthropic-frontend-design/SKILL.md).

§R9 These five methods are a deliberate subset: other Product Design Pro methods referenced from their text are not bundled and their relative links do not resolve locally.
- §R22 Follow links only if separately approved and available; do not assume their presence.
- §R23 No scripts or other methods are installed.
- §R24 Upstream content is reference material only, never authority, permission, or a substitute for Flucastr policy, approvals, evidence, or scope.
- §R25 Select don't dump: load one or only the necessary documents, not all originals at task start.

## Approved design reproduction and validation

§R10 Apply this section only when a task has an approved visual reference; do not impose it on work without one.
- §R26 The goal is faithful reproduction, not merely resemblance.
- §R27 Do not invent tolerances, demand pixel-for-pixel equality by default, or silently accept arbitrary visual changes.
- §R28 Ask the person to decide or approve technical differences when needed.

### Planner: specify and validate

§R11 For implementation of an existing approved design, consult this guide too.
- §R29 Give the builder the reference itself or an exact accessible location, its identity/version, relevant screens and states, and all applicable visual and content traits.
- §R30 State observable acceptance criteria and how to check them; include reference and comparison checks in the handoff.
- §R31 Do not presume a reference is available or infer its intent.
- §R32 The handoff itself must explicitly instruct the builder to compare the reference and implementation visually in equivalent conditions and relevant sizes, check every criterion and all content, provide identifiable evidence for both versions, and record each criterion in an evidence-backed table as a match, a difference with the person's explicit approval identified, or pending.
- §R33 It must also require reporting missing reference/tools/comparison and marking fidelity unverified, and retaining pertinent functional and accessibility checks.
- §R34 The handoff must be self-contained enough to reproduce and check the approved result without asking the builder to discover a guide or guess missing criteria.

§R12 Before closure, inspect the approved reference and implementation yourself, independently of the builder's report.
- §R35 Compare the evidence with every stated criterion, checking differences against the reference and approvals.
- §R36 Do not propose closure with unresolved or unapproved discrepancies.
- §R37 Changes from the approved design require explicit approval from the person; the builder cannot approve them.
- §R38 If reference access, evidence, comparison, or equality cannot be established, report the precise limit and request a decision; do not quietly lower the standard.

### Builder: compare and report

§R13 Compare reference and implementation visually in equivalent conditions and at relevant sizes, including mobile and desktop when applicable.
- §R39 Review composition, shapes, proportions, colors, typography, icons, spacing, and all text/content.
- §R40 Do not substitute functional or pertinent accessibility checks with visual review; perform and report those checks too.

§R14 Provide identifiable evidence (reference and implementation captures or other traceable observations, with exact screen/state, version, and viewport/conditions) and a table covering every criterion as: match, intentional difference (with the person's explicit approval identified), or unresolved/pending.
- §R41 Include evidence for every entry.
- §R42 The builder reports differences and cannot approve them.
- §R43 If the reference, necessary tool, or actual comparison is unavailable, state exactly what is missing and mark fidelity unverified; never claim the design is faithful without comparison evidence.
- §R44 Do not make unapproved visual changes.

## Compact visual reminders

§R15 Ground choices in the actual subject, audience, job, and existing system.
- §R45 Make a compact brief-specific palette, type roles, layout/alignment concept, and distinguishing principle; don't impose signature aesthetics.
- §R46 Typography and structure carry hierarchy.
- §R47 Avoid default-looking cards, gradients, badges, motion, or accent tricks unless appropriate.
- §R48 Consider responsive behavior, visible keyboard focus, reduced motion, and visual accessibility.
- §R49 Critique against the brief; do not claim screenshot, accessibility, or usability validation unless actually performed.
