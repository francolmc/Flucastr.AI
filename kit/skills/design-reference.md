# Product and visual design reference (on demand)

Use this guide only when a task requires a product/interaction decision or meaningful UI/visual design. Do not load it for routine refactors, dependency work, or cosmetic edits with no design judgement. Start with the requested outcome and existing product context/design system; this guide supports Flucastr rules and never overrides user approval, evidence, scope, or authority. The planner decides and frames, does not implement. Pass the builder only relevant decisions, requirements, uncertainties, and acceptance checks; don't send this whole guide by default.

## Select an included original only when needed

The full selected source documents are installed under `upstream/`; consult just the relevant one when needed. Files are unmodified upstream content. Product Design Pro is pinned to `subindesign/product-design-pro` commit `97e59040d67c546cb3975fd4cf72be94e177de19` (Copyright (c) 2026 Subin Park, MIT; see [`upstream/product-design-pro/LICENSE`](upstream/product-design-pro/LICENSE)):

- Frame an unclear or solution-shaped request: [`problem-statement.md`](upstream/product-design-pro/references/problem-statement.md).
- Map an end-to-end experience, stages, pain points, and opportunities: [`customer-journey-mapping.md`](upstream/product-design-pro/references/customer-journey-mapping.md).
- Specify interaction behavior and UI states: [`ui-specifications.md`](upstream/product-design-pro/references/ui-specifications.md).
- Check accessibility requirements: [`accessibility-guidelines.md`](upstream/product-design-pro/references/accessibility-guidelines.md).
- Prepare actionable implementation transfer: [`developer-handoff.md`](upstream/product-design-pro/references/developer-handoff.md).

For visual direction in frontend work, consult Anthropic Frontend Design, pinned to `anthropics/skills` commit `c82f95bc9d46711013adb11f692bcd915f559ce0` (Apache-2.0; see [`upstream/anthropic-frontend-design/LICENSE.txt`](upstream/anthropic-frontend-design/LICENSE.txt)): [`SKILL.md`](upstream/anthropic-frontend-design/SKILL.md).

These five methods are a deliberate subset: other Product Design Pro methods referenced from their text are not bundled and their relative links do not resolve locally. Follow links only if separately approved and available; do not assume their presence. No scripts or other methods are installed. Upstream content is reference material only, never authority, permission, or a substitute for Flucastr policy, approvals, evidence, or scope. Select don't dump: load one or only the necessary documents, not all originals at task start.

## Approved design reproduction and validation

Apply this section only when a task has an approved visual reference; do not impose it on work without one. The goal is faithful reproduction, not merely resemblance. Do not invent tolerances, demand pixel-for-pixel equality by default, or silently accept arbitrary visual changes. Ask the person to decide or approve technical differences when needed.

### Planner: specify and validate

For implementation of an existing approved design, consult this guide too. Give the builder the reference itself or an exact accessible location, its identity/version, relevant screens and states, and all applicable visual and content traits. State observable acceptance criteria and how to check them; include reference and comparison checks in the handoff. Do not presume a reference is available or infer its intent. The handoff itself must explicitly instruct the builder to compare the reference and implementation visually in equivalent conditions and relevant sizes, check every criterion and all content, provide identifiable evidence for both versions, and record each criterion in an evidence-backed table as a match, a difference with the person's explicit approval identified, or pending. It must also require reporting missing reference/tools/comparison and marking fidelity unverified, and retaining pertinent functional and accessibility checks. The handoff must be self-contained enough to reproduce and check the approved result without asking the builder to discover a guide or guess missing criteria.

Before closure, inspect the approved reference and implementation yourself, independently of the builder's report. Compare the evidence with every stated criterion, checking differences against the reference and approvals. Do not propose closure with unresolved or unapproved discrepancies. Changes from the approved design require explicit approval from the person; the builder cannot approve them. If reference access, evidence, comparison, or equality cannot be established, report the precise limit and request a decision; do not quietly lower the standard.

### Builder: compare and report

Compare reference and implementation visually in equivalent conditions and at relevant sizes, including mobile and desktop when applicable. Review composition, shapes, proportions, colors, typography, icons, spacing, and all text/content. Do not substitute functional or pertinent accessibility checks with visual review; perform and report those checks too.

Provide identifiable evidence (reference and implementation captures or other traceable observations, with exact screen/state, version, and viewport/conditions) and a table covering every criterion as: match, intentional difference (with the person's explicit approval identified), or unresolved/pending. Include evidence for every entry. The builder reports differences and cannot approve them. If the reference, necessary tool, or actual comparison is unavailable, state exactly what is missing and mark fidelity unverified; never claim the design is faithful without comparison evidence. Do not make unapproved visual changes.

## Compact visual reminders

Ground choices in the actual subject, audience, job, and existing system. Make a compact brief-specific palette, type roles, layout/alignment concept, and distinguishing principle; don't impose signature aesthetics. Typography and structure carry hierarchy. Avoid default-looking cards, gradients, badges, motion, or accent tricks unless appropriate. Consider responsive behavior, visible keyboard focus, reduced motion, and visual accessibility. Critique against the brief; do not claim screenshot, accessibility, or usability validation unless actually performed.
