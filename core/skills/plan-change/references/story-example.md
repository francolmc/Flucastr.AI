# Story example

```markdown
### Segment 1 — Story: <useful outcome>
As <user> I want <capability> so that <value>. (optional)
Dependencies: none ("Not applicable") | Segment <N> — <required result and reason> | External — <system, tool, requirement, or external contract needed and reason>; identify the real dependencies. (optional)
Contracts to keep: <interfaces and behavior that must stay; or "Not applicable">. (optional)
Paths likely to change: <concrete paths likely to change; if a test uses one, say whether it can move or be archived and which test must be updated; or "Not applicable">. (optional)
Concrete example of the expected result: <action or input and observable result; or "Not applicable">. (optional)
Scope: <up to three product files>
Files: <product file paths, comma-separated>
WHEN <situation> THEN <observable result> (A1)
Acceptance:
- A1: <verifiable result>; check with <command or review>; expect <result>.
TODO:
- [ ] <action on file/path> (A1). Check: `<command or signal>`; expect <result>.
Segment verification: `<command>` — level 1; exit 0; covers A1.
Handoff: <minimal context, closed decisions, paths, example, how to resume>. (optional)
```
