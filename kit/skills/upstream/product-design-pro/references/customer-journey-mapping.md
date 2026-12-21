# Customer Journey Mapping

Phase: Empathise

Use this when the experience spans sessions, channels or handoffs and nobody can see the whole of it: "map the end-to-end experience", "where do people give up", "this breaks across three teams", "what happens after they submit the form", or before a service blueprint or a redesign that crosses more than one channel.

Returns: a phase-by-phase journey for one actor in one scenario — action, channel, mindset, emotion, pain and opportunity per row — with a source per row, the moments that decide the outcome, and the assumptions still to validate.

## Procedure

1. **Name the actor, the scenario and the expectation.** The actor is the person whose journey this is, the scenario is what they are trying to accomplish, and the expectation is what they assume will happen. → done when the header holds all three and the map covers one attempt at one goal rather than a persona's whole life.

2. **Decide current or to-be, research or hypothesis, and fidelity — before drawing.** Hypothesis maps forecast where the pain is and then need validating; research maps rest on what was observed; to-be maps describe a design, not an experience. → done when all three choices are stated at the top and every hypothesis-derived row is marked as such.

3. **Derive phases from the evidence, not from the funnel.** Four to seven high-level chunks in the actor's language; department names, funnel stages and internal system names are not phases. → done when each phase traces to at least one source and none of them is an organisational unit.

4. **Fill action, channel and touchpoint per phase, with a source per row.** What the actor did, where, on which device or in which conversation, and what they were told. → done when every row carries a source, and unsourced cells read `assumed` rather than plausible.

5. **Attach mindset and emotion only where a cue exists.** Quote the cue — a remark, a pause, a retry, a call to support — and mark whether the emotion was reported or inferred. → done when no emotional entry lacks a cue and the reported and inferred entries are distinguishable at a glance.

6. **Mark pain points and drop-offs with the consequence.** A pain is a moment plus what the actor did next: abandoned, phoned, waited, retried, asked someone else. → done when each pain names the next action and the cost it imposed.

7. **Put insights and opportunities at the bottom, tied to phases.** Each opportunity names the phase, the pain it answers, the evidence behind it and the change proposed. → done when no opportunity exists without a pain and no pain is left without a proposed response.

8. **Audit for assumptions, then hand the map over as a working artefact.** Walk each phase and write the assumption it rests on plus the data type that would test it, then give the map an owner, a date and a link to the blueprint, roadmap item or ticket it informs. → done when every phase carries an assumption note and the map has an owner and a stated review trigger.

## Output

### Worked example · editorial simulation

**Current journey · P4, first-time clinic visitor.** Decide whether to change arrival instructions. P4 expects to check in before the appointment. Sources are walk-along W4 and debrief D4.

|Phase|Action and channel|Expectation and feeling|Cost and opportunity|
|---|---|---|---|
|Prepare|Opens booking email (W4)|Expects a room number, calm (D4)|Only building listed. Add entrance photo.|
|Arrive|Tries locked east door (W4)|“I thought I was late” (D4), worry inferred|Loses six minutes. Surface reception hours.|
|Recover|Calls reception and takes west lift (W4)|Relief reported (D4)|Checks in two minutes late. Link accessible route.|

The door choice is the turning point. Confirm west lift hours with Facilities before testing whether newcomers arrive without calling.

Acceptable when every cell is sourced or marked `assumed` and no emotion curve is drawn from imagination. Reject any map that shows the happy path only.

## Rules

- One actor and one scenario per map; a second actor gets a second map.
- Current and to-be never share a row without a label — the difference between them is the finding.
- Every cell carries a source or `assumed`; the two are not interchangeable.
- An emotion needs a cue. A smooth curve through the middle of the journey is invented unless the evidence puts it there.
- The map is finished when it is linked to a decision, not when it is drawn.
- Date every version: the journey changes, and an undated map quietly becomes fiction.

## Failure modes

- **Happy-path map.** Every step succeeds and the recovery paths are missing. Fix: add the failure branch at each step and mark where people leave.
- **The generic user.** One strip covers new and returning, mobile and desktop, buyer and admin. Fix: split the actor and re-derive the phases.
- **Invented emotional curve.** A tidy line of dips and peaks with no cue behind them. Fix: keep emotion in a column, per row, with the cue quoted beside it.
- **Funnel diagram redrawn.** The analytics funnel with feelings bolted on. Fix: rebuild from interviews and observation, then use the funnel only to locate where to look.
- **Map without an owner.** A polished artefact in a private deck that changes nothing. Fix: name the owner, link it to the blueprint or ticket, and set the review trigger.

## Switch or chain

- **Switch to:** [Service Blueprint](service-blueprint.md) when failures depend on invisible backstage systems and handoffs; [Ecosystem Mapping (Experience Mapping)](ecosystem-mapping.md) when multiple organisations shape the experience.
- **Pairs with:** [User Interview](user-interview.md), [Pain Point Analysis](pain-point-analysis.md), [Service Blueprint](service-blueprint.md), [Storyboarding](storyboarding.md).

## Source

[AIforPro method article](https://aiforpro.ai/customer-journey-mapping-prompts/) plus video notes: [journey mapping 101](https://www.youtube.com/watch?v=2W13ext26kQ) — supplies the five components and the insights-and-opportunities row; [choosing a mapping method](https://www.youtube.com/watch?v=2YpC3R1zNdA) — current versus to-be, hypothesis versus research, fidelity, and how a journey map differs from an experience map and a service blueprint.
