# Problem Statement

Phase: Define

Use this when the brief arrives with the answer already in it: "add a filter so users can find things", "we're rebuilding the dashboard, write the problem statement", "the team can't agree what we're solving", "turn this research into something we can design against", "write the how-might-we for the sprint". Also when a "point of view" or "user need statement" is requested — those are the same artefact under different names, and one team should use one name.

Returns: one problem statement of the form "[specific user] needs a way to [activity] because [evidence-backed insight]", with each clause traced to its source, two or three alternative framings with the reason each was rejected, and the assumption most likely to be challenged.

## Procedure

1. **Pick one name and use it throughout.** Use a declarative need statement during framing. Once agreed, move to How Might We for open ideation questions. Ask which name the organisation already uses rather than introducing a second one. → done when one term appears in the output and no synonym appears alongside it.
2. **Assemble the evidence before writing the sentence.** Quotes with source IDs, themes, journey stages, test observations. If the evidence is thin, say what is missing and what it would take to get it rather than writing a confident sentence over a gap. → done when every claim the statement makes cites a source, or is flagged as an assumption.
3. **Name the user specifically.** A researched segment or persona, with a short tagline that tells a reader who has never met them who this is: "second-time buyers comparing two saved cars on a phone, in a dealership". "Users" is not a user. → done when someone removed from the research can identify the person from the tagline alone.
4. **Write the need as a verb.** "Compare", "verify", "recover", "find out" — not "a filter", "a dashboard", "a button". Features, interface components and named technology are the failure this method exists to prevent. → done when the middle clause contains no interface noun, no technology and no product feature.
5. **Ground the because-clause in the research.** The clause carries the goal, which is the result of meeting the need — what the person can then accomplish. It is the part that has to survive scrutiny, so it cites an observation rather than an internal rationale such as revenue or a competitor's launch. → done when the because-clause names a behaviour or a consequence observed in the evidence, with its source.
6. **Test that it is not a solution wearing a problem's clothes.** If only one design could satisfy the statement, it is a requirement. If any design could satisfy it, it is too vague. → done when at least two materially different design responses could meet it, and neither is named in it.
7. **Draft two or three alternative framings and keep them.** Shift the scope: a narrower moment, a different segment, a behavioural rather than emotional framing. For each, write what it would license the team to build and what it would leave out. → done when one framing is chosen and the rejected ones are recorded with their reason, not deleted.
8. **Name the assumption a stakeholder will attack, and the cheapest test for it.** The statement is a claim about people; the challenge is usually "says who". → done when the output carries one named risk, its evidence gap, and one validation step with a date.

## Output

### Worked example · editorial simulation

**Problem statement.** Weekend volunteers need a way to identify who owns the next delivery because two drivers can otherwise turn up for the same route.

**Clause audit.** Roster R7 identifies weekend volunteers. In debriefs D2 and D5 each asked who had accepted. Dispatch log L4 records two arrivals for route 8. Whether unclear ownership caused both arrivals remains open.

Reject “build a route dashboard” because it selects a mechanism. Reject “improve logistics” because no single failure could disprove success. Check dispatch timestamps against acceptance records. If the need holds, explore both a named handover and a confirmation exchange.

Acceptable means: the statement survives having every clause questioned against a source, contains no feature, and is narrow enough that a design team could argue about how to satisfy it rather than what it means.

## Rules

- One statement, one user segment. A statement covering two audiences licenses two different designs.
- The need is a verb phrase; the moment a noun from the interface appears, stop and rewrite.
- Every clause is either evidenced or labelled an assumption — no clause is left unmarked.
- Keep the rejected framings. They are the record of what the team decided not to solve.
- If the research does not support a statement, deliver the framing as a hypothesis and say what would confirm it.
- Do not let a stakeholder's assumption enter the because-clause as though it were an insight.

## Failure modes

- **Solution in disguise.** "Users need a way to filter results" — a control described as a need. Fix: ask what the person is trying to accomplish after the filter has done its work, and write that.
- **Catch-all problem.** A statement broad enough to justify the entire roadmap: "users need a better experience". Fix: narrow to one segment, one moment and one consequence.
- **Stakeholder voice.** The because-clause repeats an internal belief — revenue pressure, a competitor's feature — with no user evidence. Fix: mark it as an assumption and attach the cheapest test.
- **Feature list in a sentence.** Three needs joined by "and", so nothing can be prioritised. Fix: split into separate statements and choose one.
- **Certainty without evidence.** A confident statement with no evidence base behind it, presented as research. Fix: deliver it as a proposed framing, name the gap, and specify how to challenge it.

## Switch or chain

- **Switch to:** [How Might We](how-might-we.md) when turning an agreed problem into open ideation prompts; [Jobs-to-be-Done (JTBD) Mapping](jobs-to-be-done.md) when analysing switching forces and workarounds.
- **Pairs with:** [Affinity Mapping](affinity-mapping.md), [Jobs-to-be-Done (JTBD) Mapping](jobs-to-be-done.md), [How Might We](how-might-we.md), [UX Goals](ux-goals.md).

## Source

[AIforPro method article](https://aiforpro.ai/problem-statement-prompts/) plus video notes: [user need statements](https://www.youtube.com/watch?v=kT0ZqwdPYRM) — supplies the interchangeable naming (problem statement, point of view, how might we), the user-need-goal equation, the rule against features inside the need, and the tagline for stakeholders who are removed from the research.
