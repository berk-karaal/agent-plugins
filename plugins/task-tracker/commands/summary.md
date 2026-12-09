---
description: Read-only status report for a task AND context priming to resume work — lists workstreams, writes nothing
argument-hint: [task-id]
disable-model-invocation: true
allowed-tools: Bash, Read, Glob, AskUserQuestion
disallowed-tools: Write, Edit
---

# Summarize task (read-only)

This command has three jobs and **writes nothing**, so the user can change direction freely
afterward:

1. **Report** the current state to the user.
2. **Prime your own context** to continue the task in this session.
3. **Ask which workstream** this session takes, so it can be claimed once the user answers.

This session's id: `${CLAUDE_SESSION_ID}`. Keep it in mind: the `task-tracking` skill needs it
to claim a workstream.

## Steps

1. **Find the vault** with the `task-tracking` skill's snippet; no config is a hard stop.

2. **Resolve the task.** Use `$ARGUMENTS` if given; else the active task; else list the open
   tasks as `/task-tracker:list` does and ask which one. `<vault>/tasks/<id>/task.md` missing:
   say so, suggest `/task-tracker:list`, stop.

3. **Read, most-recent-relevant first:**
   - `task.md` — the definition and frontmatter
   - `progress.md` — the task-level milestones
   - every `workstreams/*.md` — status, owner session, area, `updated`, next action, log, and
     the gists of its newest `## Notes` lines
   - notes in full only where the report needs them (e.g. one a recent milestone links). Do not
     read every note here: once the user picks a workstream, the skill's claim rule loads that
     workstream's own notes. Glob `notes/` for the newest few files to catch any note no
     `## Notes` list mentions.
   - With `qmd` installed, use the skill's search for anything the docs above don't answer.

4. **Print a report:**
   - the goal (1 line), project and tags;
   - what is **done**, **in progress** and **left**, citing note files where useful;
   - a workstream table: title, status, owner session (mark this session's own), area, age of
     `updated` (`date` for now), and the gist of its latest note. Flag `active` ones updated
     within 24h by another session as **probably running elsewhere**;
   - this session's id.

5. **Ask which workstream** this session works on: one of the listed ones (a stale or paused one
   can be taken over; one probably running elsewhere needs the user's explicit yes), or a new one
   (ask for its focus). Do not claim it here: once the user answers, the `task-tracking` skill's
   claim rule writes it and loads that workstream's notes.

6. **Do not write, edit, or create any file** in this command. No workstream claim, no progress
   bullet, no notes, no frontmatter change.
