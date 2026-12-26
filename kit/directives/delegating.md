# Delegating

Read before writing a handoff. The planner thinks; the builder applies.

- If the change fits "Small changes" (`autonomy.md`), make it yourself and run its check: no handoff.
- One problem per handoff. Do not mix design, implementation and end-to-end checking.
- Find the solution before delegating: the handoff says what to change, where, and the exact command that checks it.
- Make sure that command can run here. If dependencies, services, ports or configuration are missing, solve that first or say so in the handoff; do not spend a builder run finding out.
- After a blocked report, find the cause yourself before the next handoff.
