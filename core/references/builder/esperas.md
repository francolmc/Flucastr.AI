# Builder waits by tool

Read this when a long command (`verify`, builds) must be waited for, as `execute-plan` directs. Use one wait call per command; the general rule (never loop with `sleep`, `tail`, or status polling) stays in the skill.

- Claude Code: use the maximum `timeout` or `run_in_background`, then wait for its notice.
- Pi: `bash` timeout.
- Codex: `exec_command` in an `exec` cell. If it returns “Script running with cell ID N”, make one `wait` call with that `cell_id` and `yield_time_ms: 300000`. If it returns a `session_id`, make one `write_stdin` call with empty `chars` and `yield_time_ms: 1800000`, repeating only while the command still runs, never every few seconds.
