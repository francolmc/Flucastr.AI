Two automatic runs per ticket remain the limit; the second is the only automatic relaunch. Step 3c is additional only when the existing escalation ladder permits it, with all confirmations preserved.

1. After two consecutive rejections for the same defect, do not relaunch unchanged. Escalate without asking only when the existing ladder permits it; otherwise make the exact minimal patch with `executor: planner` if authorized, or respect the required confirmation and formulate it as in rule 3. After acting, report the outcome in one line.
2. Before planning, grep documentation, tests, and callers that mention the behavior. Declare each relevant file and its reason in Scope. If files are found missing mid-work, request all of them together before proceeding.
3. When stopping, give one message stating the failure, a recommendation, and the exact response needed. Never present A/B options without recommending one.
