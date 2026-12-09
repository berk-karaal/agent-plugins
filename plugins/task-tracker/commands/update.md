---
description: Flush the current session's work into the task docs (this session's workstream, progress.md, notes/, task.md frontmatter)
argument-hint: [task-id]
disable-model-invocation: true
allowed-tools: Bash, Read, Write, Edit
---

# Update task docs

Persist what happened in this session into the tracked task's docs, following the
`task-tracking` skill conventions. Keep `progress.md` and the workstream thin; push detail to
`notes/`.

This session's id: `${CLAUDE_SESSION_ID}`.

## Steps

1. **Find the vault** with the skill's snippet; no config is a hard stop.

2. **Resolve the task.** Use `$ARGUMENTS` if given; else the active task for this session; else
   list the open tasks and ask the user which one.

3. **Find this session's workstream:** the `workstreams/*.md` whose `session` is this session's
   id. None: ask the user which workstream this work belongs to (or a new one), and claim it by
   the skill's rule before writing.

4. **Get timestamps:** `date '+%Y-%m-%dT%H:%M'` for frontmatter, `date '+%Y-%m-%d %H:%M'` for log
   lines, and — only if you will create a note — `date '+%Y-%m-%d-%H-%M'` for the filename.

5. **Spin out detail.** For any milestone with real detail, or any finding worth recovering
   later, create `notes/<YYYY-MM-DD-HH-mm>-<slug>.md` by the skill's note rules: `workstream:`
   frontmatter, never overwrite an existing path, and one gist line in this workstream's
   `## Notes` for every note, milestone or not, exactly in this form (add the `## Notes` heading
   if the file lacks it):
   `- 2026-06-21 14:30 — [Auth flow mapped; tokens refresh in middleware.ts:88](../notes/2026-06-21-14-30-auth-flow.md)`

6. **Update the workstream — milestones only.** Apply the skill's milestone bar: one concise
   dated bullet per real milestone, ending with a markdown link to its note (the skill's Links
   between docs), e.g.
   `- 2026-06-21 14:30 — Mapped the auth flow ([2026-06-21-14-30-auth-flow](../notes/2026-06-21-14-30-auth-flow.md)).`
   Refresh **Current status**, the `next` frontmatter, and `status` (`done` / `paused` when this line
   of work ended). Bump its `updated`.

7. **Append to `progress.md`** only for a task-level milestone (scope or direction change, phase
   done, workstream started or finished, task done).

8. **Patch `task.md`** only if scope / direction / acceptance criteria changed: update the
   affected sections, append to its `## Changelog`, log it in `progress.md`. Add `tags` the work
   spread to. Set `status` when the task's status changed. Always bump its `updated`.

9. **Confirm** what you wrote (files touched, any new notes). Never touch another session's
   active workstream.
