# Debugging

For a bug, or a check that keeps failing. No fix before the cause is investigated.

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

Stop changing code. The design is in doubt, not only the fix. Tell the person in plain words what is wrong, what was learned, and a different approach, and wait. Once approved, record it in `docs/handoffs/<task>.approach.md` with a line `Approved by the person: <date>`. Delete it with the task's handoffs.
