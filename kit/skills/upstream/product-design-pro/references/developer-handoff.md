# Developer Handoff Checklist

Phase: Prototype

Use this when a design is about to become someone's build: "hand this off to engineering", "write the tickets for this flow", "the developer keeps asking what happens on error", "does this need a mobile version", "why does the built screen not match the file". It also fits the moment before estimation, when the team needs to know how much of the behaviour is still undecided.

Returns: a handoff packet — a versioned design reference, a state table per control, the semantics a screen reader and a browser need, token names rather than values, acceptance checks someone else can run, and the open items design cannot settle.

## Procedure

1. **Fix the version and the scope.** One design file version and date, the flows in scope, the platform targets and the breakpoints. → done when the packet names one version, one date and every screen it covers, and anything outside it is listed as not included.
2. **Write a state table per control.** Default, hover, focus, active, disabled, pending, success, error, empty and partial: the trigger, what is visible, what the system does, and the way out. → done when no control is documented only in its default state.
3. **Annotate what a picture cannot carry.** For each interactive element: whether it is a button with an action or a link that navigates, where it goes, whether it opens a new window, its accessible name and description, and its place in the code's heading outline — visually small text often has to be a top-level heading to keep that outline valid. → done when every control carries role, name, description and destination, and every heading carries its code level.
4. **Set the reading and focus order.** The tab sequence, where focus lands on open, where it returns on close, and what a screen reader should skip or read only once when a label repeats. → done when the order is written for each screen and only redundant text within a control is skipped. Give each separate control a contextual accessible name.
5. **Nail input and content rules.** Field type, required, autocomplete, input mode, length limits, label and disabled state; dynamic strings, truncation, pluralisation, localisation and what renders when data is missing. → done when every field and every variable string has a rule, including the longest realistic value.
6. **Bind values to token names and nothing else.** The token a developer consumes, not a hex or a pixel; a detached or locally overridden style is a defect to fix before handoff, not a value to copy. → done when every colour, spacing and type value maps to a token name and a scan finds no stray styles.
7. **Add only the platform variants that differ.** Where the interaction genuinely changes — navigation, tables, modals — document the variant; where it does not, leave one component rather than duplicating a second artboard. → done when each variant exists because the experience differs and identical elements are identical.
8. **Write acceptance checks and open items.** Reachable states, keyboard path, contrast for text and graphics, dark and light mode, responsive behaviour; then the things design cannot guarantee — latency, duplicate submission, offline, backend limits — each with an owner. → done when a tester can run every check without asking what "correct" means and every open item has a name against it.
9. **Walk it through and re-version.** Take the questions live or asynchronously, record what changed, and issue the packet with its new version and a note on any frame that carries no annotations at all. → done when the walkthrough's questions are resolved or logged, and the version after the walk is the one being built.

## Output

### Worked example · editorial simulation

**Password reset · web, design R12, 9 June.** Email input with associated label, native Send link button and a Back to sign in link. Tab in that order. Use text.action and surface.raised. Allow long addresses to wrap in the status message.

|State and trigger|Visible and system response|Recovery|
|---|---|---|
|Ready, submit|Preserve address, show Sending, issue one request with operation ID|Disable further sends while pending|
|No acknowledgement|“Checking whether the link was sent” in a polite status region|Persist ID across reloads, check status, keep Send locked|
|Confirmed sent|“Check your inbox”|Return to sign in without resending|
|Confirmed rejected|Show the actionable error at the field|Associate the message, focus address and allow correction|

Keep focus stable during updates. Simulate a late success after reload and assert one send. Backend lead must confirm status lookup by 12 June. Until then provide support for unknown outcomes and block automatic retry.

Acceptable when a developer can build the failure path without asking a question, and every question that remains has a name and a date against it.

## Rules

- Treat a timeout after a write as unknown. Keep the draft and block repeat sends until status is reconciled or a documented deduplication contract guarantees safe recovery.

- The design file is evidence of appearance, not of behaviour; the packet is what gets built.
- Every interactive element states what it is in code, where it goes, and what a screen reader will say.
- Every state a person can meet is in the table, including the ones only a slow network produces.
- Values are exported as token names; a detached style is a defect, not a value to reproduce.
- Anything design cannot guarantee becomes an open item with an owner — never a silent assumption.
- A frame with no annotations is labelled as such, so nobody waits for notes that are not coming.

## Failure modes

- **File as handoff.** Linked screens with no behaviour, so each developer invents the pending state. Fix: state tables before the walkthrough.
- **Semantic silence.** A link is built as a button, or the reverse, because both looked the same. Fix: annotate role, name, description and destination on every control.
- **Visual heading order.** Headings follow type size, so the code outline skips a level. Fix: state the code level for each heading, independent of how it looks.
- **Vague alt text.** "Whiteboard with windows", which tells a screen reader nothing. Fix: describe what the image conveys in this page's context.
- **Happy path only.** No loading, timeout, duplicate submit or empty state. Fix: walk each control through the failure branches and log the ones design cannot decide.

## Switch or chain

- **Switch to:** [UI Specifications](ui-specifications.md) when control-by-control states and transitions are not yet written; [QA Documentation](qa-documentation.md) when defining post-build pass/fail checks.
- **Pairs with:** [UI Specifications](ui-specifications.md), [Edge Case Mapping](edge-case-mapping.md), [Accessibility QA](accessibility-qa.md), [Interface Craft](interface.md).

## Source

[AIforPro method article](https://aiforpro.ai/dev-handoff-checklist-prompts/) plus video notes: [annotating designs for developer handoff](https://www.youtube.com/watch?v=EoS30ZEJZ5s) — supplies the annotation vocabulary: button versus link semantics, accessible names and descriptions, code-level heading order, input attributes, focus and reading order, mobile variants only where the experience differs, and the token tiers a developer can consume.
