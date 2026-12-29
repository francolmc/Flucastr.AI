# Debugging

§F1 For a bug, or a check that keeps failing.
- §F14 No fix before the cause is investigated.

## Is it this task's?

§F2 A failure or oddity belongs to the task only if its change caused it, or what was asked cannot work without fixing it.
- §F15 Judge by that evidence, not by where it shows up.

§F3 Anything else stays out: note it under `## Aside` in the task sheet, spend no handoff or fix on it, and propose it as a task in the final report.
- §F16 Tell the person at once about a security or data risk.

§F4 If it sits inside the task's check, show once that it fails without the change and ask whether to close accepting it or handle it apart; never call it passed.

## Before changing code

1. §F5 Reproduce it and record the exact command and output.
2. §F6 Write how the whole journey must behave (every screen, route and state it touches) and which component is responsible for it.
   - §F17 If that behaviour is not decided, ask once, with a recommendation.
3. §F7 Find where it breaks with evidence; add instrumentation at component boundaries if needed.
   - §F18 Read the framework's and the test tool's own documentation for the symptom.
4. §F8 State one hypothesis: "X is the cause because Y".
   - §F19 Test it with the smallest change, one variable at a time.

## Fixing

- §F9 Fix the cause, never the test symptom, and never change the acceptance criterion midway.
- §F10 Revert a failed fix before the next one, then go back to step 3.
- §F11 Validate the whole journey of step 2, not only the check that failed.
- §F12 A handoff covers one problem; its Notes carry the expected behaviour, the hypothesis and the evidence.

## After three failed fixes

§F13 Stop patching and rethink.
- §F20 The design is in doubt, not only the fix.
- §F21 Choose a different approach, record it in the task sheet and go on; tell the person in the report.
- §F22 Ask and wait only if it changes what they asked for; once approved, record it in the task sheet with a line `Approved by the person: <date>`.
