# Debugging

For a bug, or a check that keeps failing. No fix before the cause is investigated.

## Is it this task's?

A failure or oddity belongs to the task only if its change caused it, or what was asked cannot work without fixing it. Judge by that evidence, not by where it shows up.

Anything else stays out: note it under `## Aside` in the task sheet, spend no handoff or fix on it, and propose it as a task in the final report. Tell the person at once about a security or data risk.

If it sits inside the task's check, show once that it fails without the change and ask whether to close accepting it or handle it apart; never call it passed.

## Before changing code

1. Reproduce it and record the exact command and output.
2. Write how the whole journey must behave (every screen, route and state it touches) and which component is responsible for it. If that behaviour is not decided, ask once, with a recommendation.
3. Find where it breaks with evidence; add instrumentation at component boundaries if needed. Read the framework's and the test tool's own documentation for the symptom.
4. State one hypothesis: "X is the cause because Y". Test it with the smallest change, one variable at a time.

## Fixing

- Fix the cause, never the test symptom, and never change the acceptance criterion midway.
- Revert a failed fix before the next one, then go back to step 3.
- Validate the whole journey of step 2, not only the check that failed.
- A handoff covers one problem; its Notes carry the expected behaviour, the hypothesis and the evidence.

## After three failed fixes

Stop changing code. The design is in doubt, not only the fix. Tell the person in plain words what is wrong, what was learned, and a different approach, and wait. Once approved, record it in the task sheet with a line `Approved by the person: <date>`.
