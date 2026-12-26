# Triage

Before asking approval of a task, and before the first builder of a task nobody triaged (for example, one already started), find what would leave it half done. Small changes skip this. Read what the task rests on (contract, design, `docs/project.md`, its sheet, the code it touches); do not guess.

The approval question says, in plain words:

1. **Result:** what the person will be able to do or see when it is done; if nothing visible, say so.
2. **Done when:** one check for the whole task, not only its subtasks, and whether it covers test data or real use. Write it in the task's backlog line.
3. **Could block closing:** legal, credentials, third parties, pending decisions, missing data or infrastructure. Resolve each now, or propose it as its own task that blocks only what it affects (e.g. activation), so this one can close. If none, say so.
4. **First delivery:** the smallest part the person can try. Cut by usable results rather than layers.

Before the first handoff, write the subtasks in `BACKLOG.md`, each with its own check and small enough for one handoff; split one that is not.

This is part of the one approval, not an extra one. On an approved task, state the four points and continue; ask only if one changes what was asked.

## Later

- Never attach a condition without saying who can meet it and what it stops. If the person cannot, propose it as a separate task.
- A blocker found midway is raised then, not at the end, the same way. Adding a task or narrowing this one needs the person's yes.
- Work the task's check does not cover is proposed as its own task, not added to this one.
