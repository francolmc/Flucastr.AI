# Triage

§T1 Before asking approval of a task, and before the first builder of a task nobody triaged (for example, one already started), find what would leave it half done.
- §T12 Small changes skip this.
- §T13 Read what the task rests on (contract, design, `docs/project.md`, its sheet, the code it touches); do not guess.

§T2 The approval question says, in plain words:

1. §T3 **Result:** what the person will be able to do or see when it is done; if nothing visible, say so.
2. §T4 **Done when:** one check for the whole task, not only its subtasks, and whether it covers test data or real use.
   - §T14 Write it in the task's backlog line.
3. §T5 **Could block closing:** legal, credentials, third parties, pending decisions, missing data or infrastructure.
   - §T15 Resolve each now, or propose it as its own task that blocks only what it affects (e.g. activation), so this one can close.
   - §T16 If none, say so.
4. §T6 **First delivery:** the smallest part the person can try.
   - §T17 Cut by usable results rather than layers.

§T7 Before the first handoff, write the subtasks in `BACKLOG.md`, each with its own check and small enough for one handoff; split one that is not.
- §T21 Check this before asking approval, and list the subtasks in that question: each is one result with one check.
  - §T22 Split one that mixes kinds of check (a test, a visual comparison, the person's approval).

§T8 This is part of the one approval, not an extra one.
- §T18 On an approved task, state the four points and continue; ask only if one changes what was asked.

## Later

- §T9 Never attach a condition without saying who can meet it and what it stops.
  - §T19 If the person cannot, propose it as a separate task.
- §T10 A blocker found midway is raised then, not at the end, the same way.
  - §T20 Adding a task or narrowing this one needs the person's yes.
- §T11 Work the task's check does not cover is proposed as its own task, not added to this one.
