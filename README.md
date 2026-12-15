# Montseny Radar: weekly research

Local events and park alerts in and around the Montseny (Catalonia), found each week by a Claude scheduled task and checked before they reach Montseny Radar, the Wild Moon team's internal calendar.

- `WEEKLY_TASK.md`: the task's instructions.
- `events.json`: the events. Each one links to the primary source that states its date.
- `check.mjs` and `research-rules.mjs`: the rules the file must pass (`node check.mjs`). The app checks it again with its own copy.

This repository holds public event information only: no prices, no bookings, no personal data. The weekly task can only write here; it has no access to the app. `main` is locked; the task pushes to `claude/research-YYYY-MM-DD` branches.
