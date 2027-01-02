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

## Approved design: one capture, the person decides

§R10 Apply this section only when a task has an approved visual reference; do not impose it on work without one.
- §R26 The goal is faithful reproduction; the person judges it.

§R11 Builder: give it the reference or its exact location, and the screens and states to build.
- §R31 Do not presume a reference is available or infer its intent.
- §R50 The builder does not compare: its handoff asks for code and tests, with no visual comparison, captures or criteria table.
- §R44 It makes no unapproved visual changes.

§R12 After accepting the delivery, take one capture of each changed screen, at the reference's size; the captures and the program that takes them go under `docs/handoffs/evidence/<ID>/`.
- §R51 In one message give each screen, the path of its reference and of its capture as plain text, never as an image or a link (a terminal shows only the label), and ask what to fix or whether it is fine; the person decides.
- §R36 Do not close before that answer; after a fix, show a new capture of that screen only.
- §R52 Add sizes or states only if the person asks.
- §R38 If you cannot capture or reach the reference, say what is missing and ask the person to look at the running product; never call it faithful.

## Compact visual reminders

§R15 Ground choices in the actual subject, audience, job, and existing system.
- §R45 Make a compact brief-specific palette, type roles, layout/alignment concept, and distinguishing principle; don't impose signature aesthetics.
- §R46 Typography and structure carry hierarchy.
- §R47 Avoid default-looking cards, gradients, badges, motion, or accent tricks unless appropriate.
- §R48 Consider responsive behavior, visible keyboard focus, reduced motion, and visual accessibility.
- §R49 Critique against the brief; do not claim screenshot, accessibility, or usability validation unless actually performed.
