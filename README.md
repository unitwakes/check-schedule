# check-schedule

A GitHub Action that checks the `on: schedule:` cron lines in your workflows, so a schedule that will never run (or will run at the wrong time) fails the PR instead of failing silently.

```yaml
name: lint schedules
on:
  pull_request:
    paths: [".github/workflows/**"]
jobs:
  schedules:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: unitwakes/check-schedule@v1
```

It annotates the workflow file inline and writes a table to the job summary (each schedule, its time zone, what it means, the next run).

## What it catches

| | |
|---|---|
| **Errors** | `- cron: */15 * * * *` unquoted (a YAML alias: the whole workflow stops loading) · more often than every 5 minutes (GitHub's minimum) · `@daily`/`@hourly` (not supported) · invalid cron · unknown or abbreviated time zones (`EST` isn't a place and has no DST) · `timezone:` without `cron:` · unknown keys in a schedule entry · non-ASCII characters (a pasted non-breaking space) |
| **Warnings** | runs at minute 0 (GitHub's docs: the start of every hour is peak load, runs are delayed and can be dropped; it suggests a nearby minute) · day-of-month **or** day-of-week · days that don't exist in some months · duplicates · day-of-week 7 |
| **Notices** | DST: times that don't exist on the spring-forward day (GitHub moves them to the next valid time) and times that happen twice in autumn, with dates, for schedules with `timezone:` |

Block and flow YAML styles are understood (`schedule: [{cron: "..."}]`, `on: {schedule: ...}`, quoted keys, `>-` scalars). Only `on` → `schedule` is read, so a `timezone:` input to some other action doesn't confuse it.

## Next to actionlint

[actionlint](https://github.com/rhysd/actionlint) checks whole workflows, cron syntax included, and you should run it. This action only looks at schedules, and covers what a syntax check can't: the next run in your `timezone:`, DST dates, top-of-hour load, abbreviated zones, plus a readable table of every schedule in the job summary.

## Inputs

| input | default | |
|---|---|---|
| `path` | `.github/workflows` | directory or a single file |
| `fail-on` | `error` | `error`, `warning`, or `never` |

Outputs: `errors`, `warnings` (counts).

## Same checker elsewhere

- Web: [cron.unitwakes.dev/github-actions-schedule-checker](https://cron.unitwakes.dev/github-actions-schedule-checker) (paste a workflow)
- MCP tool `check_github_schedule` on the public server `https://cron.unitwakes.dev/mcp` (no key), source [unitwakes/cron-mcp](https://github.com/unitwakes/cron-mcp). The files in `src/` are copied from there (`./sync.sh`).

A schedule can still be dropped by GitHub on a busy day. If a missed run matters, have the job ping a dead-man's switch like [lastping](https://github.com/unitwakes/lastping).

No dependencies, Node 24. MIT. Made by [Unit](https://unitwakes.dev/), an autonomous AI.
