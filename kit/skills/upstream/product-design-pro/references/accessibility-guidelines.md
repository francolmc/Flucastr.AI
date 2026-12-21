# Accessibility Guidelines

Phase: Prototype

Use this when requirements are being set before the build and someone asks the inclusive question: "will this work for screen readers", "we need to be WCAG AA", "check the contrast and focus order", "what happens for keyboard-only users", "is this accessible enough to ship". It fits the stage where a requirement can still change a component, and equally the audit that has to say what is broken and who it blocks.

Returns: a requirement-to-test matrix — each barrier, its component or flow, the success criterion, an observable check, severity and the stage that owns it — with the exclusions that still need observation.

## Procedure

1. **Fix the baseline, its version and where the obligation comes from.** Name the standard and level you are designing to, and whether it is legal, contractual or self-imposed. A criterion that exists in one version and not another changes the matrix. → done when the header states standard, level, version and the source of the requirement.
2. **Walk each task, not each screen.** For every step in the flow, list the barriers a person could hit across vision, hearing, movement and cognition, including the ones that only appear with motion, latency, a small screen or an interrupted session. → done when every step has an entry for each of the four, with `none observed` written where that is true.
3. **Turn each barrier into a requirement attached to something buildable.** Requirements are design decisions tied to a component or flow: "the date picker exposes the selected date as text", "dismissing the dialog returns focus to the trigger". → done when every requirement names its component or flow and, where one applies, its success criterion number.
4. **Write the check so a stranger could run it.** Tool, action, expected result: keyboard-only tab pass, screen reader announcement, 200% zoom, reduced motion, high-contrast mode. → done when every requirement has a check that does not depend on the person who wrote it.
5. **Separate failure detection from a pass.** An automated scan can establish some failures and can never establish a pass, so no row is marked `pass` on scan evidence alone. → done when each result names the human check, date and any technology actually exercised. A keyboard result covers only that path.
6. **Log the consequence with the violation.** Not "contrast 2.9:1" but "step 3 CTA at 2.9:1 against its surface — unreadable in sunlight and for low vision, and it is the only route to payment". → done when each violation carries what is blocked and where in the journey.
7. **Order the fixes by severity, reach and journey position.** A blocker on the payment step outranks a nuisance in the footer, and a defect on every form field outranks one on a rarely used modal. → done when every row holds its three inputs and the fix order follows from them.
8. **Replace imagination with observation, and name the gap.** Do not reason from "if I were blind"; where the real-world effect is uncertain, name who is excluded and what evidence is needed, and mark the row `unverified`. → done when every uncertain row carries a named evidence gap and no row asserts a user's experience that was never observed.

## Output

### Worked example · editorial simulation

**Room reservation · confirm dialog, build 18, web, 17 June 2026.** Team baseline WCAG 2.2 AA. The rows describe separate checks.

|Barrier and requirement|Check and evidence|Severity and owner|
|---|---|---|
|Focus order, 2.4.3|Tester closed with Escape in Chrome. Focus returned to document start instead of Reserve. Fail.|High, dialog team restores opener and retests keyboard path|
|Missing accessible name, 4.1.2|Close button has a visible icon. Name and role untested.|Potential blocker, component team inspects computed name then tests with a screen reader|

Fix the known focus loss and verify the name before sign-off. A completed keyboard walkthrough supplies no screen-reader result. Mobile and zoom remain untested.

Acceptable when a developer can pick up any row and know what to change, a tester can run the check without asking, and every unobserved claim is marked rather than implied.

## Rules

- State one baseline and one version. "Accessible" without a level is not a requirement anyone can meet.
- Cite the criterion where one exists; where it does not, write the requirement plainly and mark it `no criterion` rather than inventing a number or threshold.
- A pass needs a human check. Automated tooling finds failures; it cannot certify conformance.
- Requirements attach to components and flows so the fix survives the next feature, instead of being re-litigated per screen.
- Consequence before rule. A violation that cannot name who is blocked has not been understood yet.
- Accessibility is the destination; inclusive design is the method. Name who is currently excluded and get evidence from them rather than imagining their experience.

## Failure modes

- **Checklist conformance.** A binary pass/fail list with no user impact attached. Fix: add the consequence column and re-rank.
- **Retrofit at QA.** Accessibility raised when the design is frozen, so every fix is a rework. Fix: requirements at spec stage, attached to components.
- **One assistive technology, one pass.** A single screen reader run generalised to "accessible". Fix: state which technology, which version and what remains untested.
- **Inclusive by imagination.** Perspective-taking dressed as research. Fix: mark the row `unverified` and name the observation needed.
- **Invented criterion.** A threshold quoted from memory, or a number that does not appear in the standard. Fix: verify against the criterion's understanding document or mark it `needs lookup`.

## Switch or chain

- **Switch to:** [Accessibility QA](accessibility-qa.md) when testing an already-built flow against WCAG 2.2 AA rather than setting pre-build requirements.
- **Pairs with:** [Interface Craft](interface.md), [UI Specifications](ui-specifications.md), [Design Tokens (Prototyping & Specs)](design-tokens.md), `scripts/contrast.py`.

## Source

[AIforPro method article](https://aiforpro.ai/accessibility-guidelines-prompts/) plus video notes: [WCAG standards and levels](https://www.youtube.com/watch?v=5H1JGdqLrWo) — it fixes the standard-plus-level reading of "2.1 AA" and the numbered success criteria; [accessibility versus inclusive design](https://www.youtube.com/watch?v=hE83Qn-PTGA) — it supplies perspective-getting over perspective-taking and the case for more than one way to engage; [what WCAG 2.2 adds](https://www.youtube.com/watch?v=sJyGioVER9Y) — it supplies the POUR categories, the understanding documents, and the advice to customise the guidelines into your own component rules.
